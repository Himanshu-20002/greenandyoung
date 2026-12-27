'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, ChevronDown, Loader2, Minus, Plus, Sparkles, X } from 'lucide-react'
import {
  fetchPublicProductDetail,
  previewSingleProductEstimateApi,
} from '@/lib/interior/client/api'
import { formatPaiseToInr, PRICING_METHOD_LABELS } from '@/lib/interior/client/formatters'
import type {
  ColourSwatch,
  ProjectEstimateResult,
  PublicProductDetail,
  RoomDimensions,
} from '@/lib/interior/client/types'

export interface ConfiguratorSelectionPayload {
  productId: string
  materialId: string | null
  finishId: string | null
  selectedColour: ColourSwatch | null
  selectedOptionIds: string[]
  dimensions: Record<string, number> | null
  quantity: number
  notes: string | null
}

type StepKey = 'material' | 'finish' | 'colour' | 'size'
type SizeMode = 'compact' | 'standard' | 'large' | 'room' | 'custom'
type PresetMode = 'compact' | 'standard' | 'large'

/** UI starting points only — the server validates against product constraints and prices nothing here. */
const SQFT_PRESETS: Record<PresetMode, { lengthFt: number; heightFt: number }> = {
  compact: { lengthFt: 6, heightFt: 7 },
  standard: { lengthFt: 8, heightFt: 8 },
  large: { lengthFt: 10, heightFt: 9 },
}
const RFT_PRESETS: Record<PresetMode, { runningFt: number }> = {
  compact: { runningFt: 6 },
  standard: { runningFt: 10 },
  large: { runningFt: 14 },
}

function clamp(value: number, min?: number | null, max?: number | null): number {
  let out = value
  if (min != null && out < min) out = min
  if (max != null && out > max) out = max
  return out
}

function resolveDimensions(
  product: PublicProductDetail,
  mode: SizeMode,
  custom: { lengthFt: string; heightFt: string; runningFt: string },
  roomDims?: RoomDimensions | null
): Record<string, number> | null {
  const c = product.dimensionConstraints
  if (product.pricingMethod === 'PER_SQFT') {
    if (mode === 'custom') {
      const l = Number(custom.lengthFt)
      const h = Number(custom.heightFt)
      return l > 0 && h > 0 ? { lengthFt: l, heightFt: h } : null
    }
    let l: number
    let h: number
    if (mode === 'room' && roomDims?.lengthFt) {
      l = roomDims.lengthFt
      h = roomDims.heightFt ?? 8
    } else {
      const preset = SQFT_PRESETS[mode === 'room' ? 'standard' : mode]
      l = preset.lengthFt
      h = preset.heightFt
    }
    return {
      lengthFt: clamp(l, c?.minLengthFt, c?.maxLengthFt),
      heightFt: clamp(h, c?.minHeightFt, c?.maxHeightFt),
    }
  }
  if (product.pricingMethod === 'PER_RFT') {
    if (mode === 'custom') {
      const r = Number(custom.runningFt)
      return r > 0 ? { runningFt: r } : null
    }
    const r =
      mode === 'room' && roomDims?.lengthFt
        ? roomDims.lengthFt
        : RFT_PRESETS[mode === 'room' ? 'standard' : mode].runningFt
    return { runningFt: clamp(r, c?.minLengthFt, c?.maxLengthFt) }
  }
  return null
}

function describeDimensions(dims: Record<string, number> | null): string {
  if (!dims) return 'Not set'
  if (dims.runningFt) return `${dims.runningFt} running ft`
  if (dims.lengthFt && dims.heightFt) return `${dims.lengthFt} × ${dims.heightFt} ft`
  return 'Custom'
}

interface ConfiguratorDrawerProps {
  productId: string | null
  roomLabel: string
  roomDimensions?: RoomDimensions | null
  mode: 'save' | 'setup' | 'locked'
  saving: boolean
  onClose: () => void
  onAdd: (payload: ConfiguratorSelectionPayload) => Promise<void>
}

export function ConfiguratorDrawer(props: ConfiguratorDrawerProps) {
  return (
    <AnimatePresence>
      {props.productId && <DrawerPanel key={props.productId} {...props} productId={props.productId} />}
    </AnimatePresence>
  )
}

function DrawerPanel({
  productId,
  roomLabel,
  roomDimensions,
  mode,
  saving,
  onClose,
  onAdd,
}: ConfiguratorDrawerProps & { productId: string }) {
  const reduceMotion = useReducedMotion()
  const closeRef = useRef<HTMLButtonElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const [product, setProduct] = useState<PublicProductDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [materialId, setMaterialId] = useState<string | null>(null)
  const [finishId, setFinishId] = useState<string | null>(null)
  const [colour, setColour] = useState<ColourSwatch | null>(null)
  const [optionIds, setOptionIds] = useState<string[]>([])
  const [sizeMode, setSizeMode] = useState<SizeMode>(roomDimensions?.lengthFt ? 'room' : 'standard')
  const [custom, setCustom] = useState({ lengthFt: '', heightFt: '', runningFt: '' })
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState('')
  const [openStep, setOpenStep] = useState<StepKey | null>(null)
  const [showMore, setShowMore] = useState(false)

  const [estimate, setEstimate] = useState<ProjectEstimateResult | null>(null)
  const [estimating, setEstimating] = useState(false)
  const [estimateError, setEstimateError] = useState<string | null>(null)
  const [addError, setAddError] = useState<string | null>(null)

  // Focus management, Esc to close, and body scroll lock
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      previouslyFocused?.focus?.()
    }
  }, [onClose])

  // Load product and pre-select smart defaults
  useEffect(() => {
    let active = true
    fetchPublicProductDetail(productId)
      .then((detail) => {
        if (!active) return
        setProduct(detail)
        const defaultMat = detail.defaultMaterialId || detail.allowedMaterials[0]?.id || null
        setMaterialId(defaultMat)
        const compat = detail.allowedFinishes.filter(
          (f) =>
            !defaultMat ||
            f.compatibleMaterialIds.length === 0 ||
            f.compatibleMaterialIds.includes(defaultMat)
        )
        const defaultFin =
          (detail.defaultFinishId && compat.find((f) => f.id === detail.defaultFinishId)?.id) ||
          compat[0]?.id ||
          null
        setFinishId(defaultFin)
        setColour(compat.find((f) => f.id === defaultFin)?.colourPalette[0] ?? null)
        if (detail.allowedMaterials.length > 0) setOpenStep('material')
        else if (detail.allowedFinishes.length > 0) setOpenStep('finish')
        else if (detail.pricingMethod !== 'CUSTOM_QUOTE') setOpenStep('size')
      })
      .catch((err) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Unable to load this design.')
      })
    return () => {
      active = false
    }
  }, [productId])

  const compatibleFinishes = useMemo(() => {
    if (!product) return []
    return product.allowedFinishes.filter(
      (f) =>
        !materialId ||
        f.compatibleMaterialIds.length === 0 ||
        f.compatibleMaterialIds.includes(materialId)
    )
  }, [product, materialId])

  const activeFinish = compatibleFinishes.find((f) => f.id === finishId) ?? null
  const activeMaterial = product?.allowedMaterials.find((m) => m.id === materialId) ?? null

  const steps = useMemo<StepKey[]>(() => {
    if (!product) return []
    const list: StepKey[] = []
    if (product.allowedMaterials.length > 0) list.push('material')
    if (product.allowedFinishes.length > 0) list.push('finish')
    if (activeFinish && activeFinish.colourPalette.length > 0) list.push('colour')
    if (product.pricingMethod !== 'CUSTOM_QUOTE') list.push('size')
    return list
  }, [product, activeFinish])

  const dimensions = useMemo(
    () => (product ? resolveDimensions(product, sizeMode, custom, roomDimensions) : null),
    [product, sizeMode, custom, roomDimensions]
  )

  const advanceFrom = (key: StepKey) => {
    const idx = steps.indexOf(key)
    setOpenStep(idx >= 0 && idx < steps.length - 1 ? steps[idx + 1] : null)
  }

  const chooseMaterial = (id: string) => {
    setMaterialId(id)
    if (product) {
      const nextCompat = product.allowedFinishes.filter(
        (f) => f.compatibleMaterialIds.length === 0 || f.compatibleMaterialIds.includes(id)
      )
      if (!nextCompat.some((f) => f.id === finishId)) {
        const next = nextCompat[0] ?? null
        setFinishId(next?.id ?? null)
        setColour(next?.colourPalette[0] ?? null)
      }
    }
    advanceFrom('material')
  }

  const chooseFinish = (id: string) => {
    setFinishId(id)
    setColour(compatibleFinishes.find((f) => f.id === id)?.colourPalette[0] ?? null)
    advanceFrom('finish')
  }

  // Debounced, abortable live server estimate — stale prices are cleared on failure
  useEffect(() => {
    if (!product) return
    const timer = setTimeout(() => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setEstimating(true)
      setEstimateError(null)
      previewSingleProductEstimateApi(
        {
          productId: product.id,
          materialId,
          finishId,
          selectedOptionIds: optionIds,
          dimensions,
          quantity,
        },
        controller.signal
      )
        .then((res) => {
          if (!controller.signal.aborted) setEstimate(res)
        })
        .catch((err) => {
          if (controller.signal.aborted) return
          setEstimate(null)
          setEstimateError(err instanceof Error ? err.message : 'Unable to calculate estimate.')
        })
        .finally(() => {
          if (!controller.signal.aborted) setEstimating(false)
        })
    }, 300)
    return () => {
      clearTimeout(timer)
      abortRef.current?.abort()
    }
  }, [product, materialId, finishId, optionIds, dimensions, quantity])

  const heroImage = useMemo(() => {
    if (!product || product.images.length === 0) return null
    return (
      product.images.find((i) => i.materialId === materialId && i.finishId === finishId) ??
      product.images.find((i) => i.materialId === materialId && !i.finishId) ??
      product.images.find((i) => i.isPrimary) ??
      product.images[0]
    )
  }, [product, materialId, finishId])

  const handleAdd = async () => {
    if (!product || mode === 'locked') return
    setAddError(null)
    try {
      await onAdd({
        productId: product.id,
        materialId,
        finishId,
        selectedColour: colour,
        selectedOptionIds: optionIds,
        dimensions,
        quantity,
        notes: notes.trim() || null,
      })
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to add this design.')
    }
  }

  const stepTitle: Record<StepKey, string> = {
    material: 'Material',
    finish: 'Finish',
    colour: 'Colour',
    size:
      product?.pricingMethod === 'FIXED' || product?.pricingMethod === 'PER_UNIT'
        ? 'Quantity'
        : 'Size',
  }

  const stepValue = (key: StepKey): string => {
    if (key === 'material') return activeMaterial?.name ?? 'Choose'
    if (key === 'finish') return activeFinish?.name ?? 'None compatible'
    if (key === 'colour') return colour?.name ?? 'Choose'
    if (product?.pricingMethod === 'FIXED' || product?.pricingMethod === 'PER_UNIT') {
      return `${quantity} ${quantity === 1 ? 'unit' : 'units'}`
    }
    return describeDimensions(dimensions)
  }

  const isPriced =
    estimate && estimate.status !== 'QUOTATION_REQUIRED' && estimate.estimatedTotalPaise !== null

  const sizePresets: Array<{ key: SizeMode; label: string; sub: string }> = []
  if (product && (product.pricingMethod === 'PER_SQFT' || product.pricingMethod === 'PER_RFT')) {
    if (roomDimensions?.lengthFt) {
      sizePresets.push({
        key: 'room',
        label: 'Fit my room',
        sub: describeDimensions(resolveDimensions(product, 'room', custom, roomDimensions)),
      })
    }
    for (const m of ['compact', 'standard', 'large'] as PresetMode[]) {
      sizePresets.push({
        key: m,
        label: m.charAt(0).toUpperCase() + m.slice(1),
        sub: describeDimensions(resolveDimensions(product, m, custom, roomDimensions)),
      })
    }
    sizePresets.push({ key: 'custom', label: 'Custom', sub: 'Enter size' })
  }

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[60] bg-[#1C1917]/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={product ? `Customise ${product.name}` : 'Customise design'}
        className="fixed right-0 top-0 z-[61] h-full w-full sm:max-w-[580px] bg-white shadow-2xl flex flex-col will-change-transform transform-gpu"
        initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
        animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
        transition={{ type: 'tween', duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#F1ECE5]">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C6D3F]">
              Customising for {roomLabel}
            </p>
            <h2 className="font-serif text-2xl text-[#1C1917] truncate">
              {product?.name ?? 'Loading design…'}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 flex-shrink-0 rounded-full border border-[#E7E3DC] flex items-center justify-center text-[#57534E] hover:bg-[#FAF8F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadError ? (
            <p role="alert" className="m-6 p-4 rounded-2xl bg-rose-50 text-sm text-rose-800">
              {loadError}
            </p>
          ) : !product ? (
            <div className="p-6 space-y-4 animate-pulse">
              <div className="aspect-[16/10] rounded-2xl bg-[#F1E9E2]" />
              <div className="h-12 rounded-xl bg-[#F4F0EA]" />
              <div className="h-12 rounded-xl bg-[#F4F0EA]" />
            </div>
          ) : (
            <>
              {/* Preview with cross-fade */}
              <div className="relative aspect-[16/10] bg-[#F1E9E2] overflow-hidden">
                <AnimatePresence mode="popLayout">
                  {heroImage ? (
                    <motion.div
                      key={heroImage.id}
                      className="absolute inset-0"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.45 }}
                    >
                      <Image
                        src={heroImage.secureUrl}
                        alt={heroImage.altText || product.name}
                        fill
                        sizes="580px"
                        quality={80}
                        className="object-cover"
                      />
                    </motion.div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[#8C6D3F]/60">
                      <Sparkles className="w-8 h-8" />
                    </div>
                  )}
                </AnimatePresence>
                <span className="absolute left-4 bottom-4 inline-flex items-center px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-medium text-[#1C1917]">
                  {PRICING_METHOD_LABELS[product.pricingMethod]}
                </span>
              </div>

              <p className="px-6 pt-5 text-sm text-[#57534E] leading-relaxed">{product.description}</p>

              {/* Stepped choices */}
              <ol className="px-6 py-5 space-y-3">
                {steps.map((key, idx) => {
                  const open = openStep === key
                  const done = !open && stepValue(key) !== 'Choose'
                  return (
                    <li
                      key={key}
                      className={`rounded-2xl border transition-colors ${
                        open ? 'border-[#1C1917] bg-white' : 'border-[#E7E3DC] bg-[#FCFBF9]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenStep(open ? null : key)}
                        aria-expanded={open}
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-left cursor-pointer"
                      >
                        <span
                          className={`w-6 h-6 flex-shrink-0 rounded-full flex items-center justify-center text-[11px] font-mono ${
                            done
                              ? 'bg-[#8C6D3F] text-white'
                              : open
                              ? 'bg-[#1C1917] text-white'
                              : 'bg-[#E7E3DC] text-[#78716C]'
                          }`}
                        >
                          {done ? <Check className="w-3 h-3" /> : idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-[#1C1917]">{stepTitle[key]}</span>
                        <span className="ml-auto text-xs text-[#78716C] truncate max-w-[45%]">{stepValue(key)}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#A8A29E] transition-transform ${open ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {open && (
                        <div className="px-4 pb-4 animate-fade-in">
                          {key === 'material' && (
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                              {product.allowedMaterials.map((m) => {
                                const sel = m.id === materialId
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => chooseMaterial(m.id)}
                                    aria-pressed={sel}
                                    className={`group text-left rounded-xl overflow-hidden border transition-colors cursor-pointer ${
                                      sel ? 'border-[#1C1917] ring-2 ring-[#C5A880]/40' : 'border-[#E7E3DC] hover:border-[#C5A880]'
                                    }`}
                                  >
                                    <span className="relative block aspect-square bg-[#F1E9E2]">
                                      {m.image?.secureUrl && (
                                        <Image src={m.image.secureUrl} alt="" fill sizes="110px" quality={65} className="object-cover" />
                                      )}
                                      {sel && (
                                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1C1917] text-white flex items-center justify-center">
                                          <Check className="w-3 h-3" />
                                        </span>
                                      )}
                                    </span>
                                    <span className="block px-2 py-1.5 text-[11px] font-medium text-[#1C1917] leading-tight truncate">
                                      {m.name}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          )}

                          {key === 'finish' &&
                            (compatibleFinishes.length === 0 ? (
                              <p className="text-xs text-[#78716C]">
                                No finishes are compatible with {activeMaterial?.name ?? 'this material'} yet.
                              </p>
                            ) : (
                              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                                {compatibleFinishes.map((f) => {
                                  const sel = f.id === finishId
                                  return (
                                    <button
                                      key={f.id}
                                      type="button"
                                      onClick={() => chooseFinish(f.id)}
                                      aria-pressed={sel}
                                      className={`text-left rounded-xl overflow-hidden border transition-colors cursor-pointer ${
                                        sel ? 'border-[#1C1917] ring-2 ring-[#C5A880]/40' : 'border-[#E7E3DC] hover:border-[#C5A880]'
                                      }`}
                                    >
                                      <span className="relative block aspect-square bg-[#F1E9E2]">
                                        {f.image?.secureUrl && (
                                          <Image src={f.image.secureUrl} alt="" fill sizes="110px" quality={65} className="object-cover" />
                                        )}
                                        {sel && (
                                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1C1917] text-white flex items-center justify-center">
                                            <Check className="w-3 h-3" />
                                          </span>
                                        )}
                                      </span>
                                      <span className="block px-2 py-1.5 text-[11px] font-medium text-[#1C1917] leading-tight truncate">
                                        {f.name}
                                      </span>
                                    </button>
                                  )
                                })}
                              </div>
                            ))}

                          {key === 'colour' && activeFinish && (
                            <div className="flex flex-wrap gap-3">
                              {activeFinish.colourPalette.map((sw) => {
                                const sel = colour?.hex === sw.hex
                                return (
                                  <button
                                    key={`${sw.name}-${sw.hex}`}
                                    type="button"
                                    onClick={() => {
                                      setColour(sw)
                                      advanceFrom('colour')
                                    }}
                                    aria-pressed={sel}
                                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                                  >
                                    <span
                                      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-transform ${
                                        sel ? 'border-[#1C1917] scale-110' : 'border-[#E7E3DC]'
                                      }`}
                                      style={{ backgroundColor: sw.hex }}
                                    >
                                      {sel && <Check className="w-4 h-4 text-white drop-shadow" />}
                                    </span>
                                    <span className="text-[10px] text-[#57534E]">{sw.name}</span>
                                  </button>
                                )
                              })}
                            </div>
                          )}

                          {key === 'size' &&
                            (product.pricingMethod === 'FIXED' || product.pricingMethod === 'PER_UNIT' ? (
                              <div className="inline-flex items-center rounded-full border border-[#E7E3DC]">
                                <button
                                  type="button"
                                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                  aria-label="Decrease quantity"
                                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#FAF8F5] cursor-pointer"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-10 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setQuantity((q) => Math.min(1000, q + 1))}
                                  aria-label="Increase quantity"
                                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#FAF8F5] cursor-pointer"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                  {sizePresets.map((p) => {
                                    const sel = sizeMode === p.key
                                    return (
                                      <button
                                        key={p.key}
                                        type="button"
                                        onClick={() => setSizeMode(p.key)}
                                        aria-pressed={sel}
                                        className={`text-left rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${
                                          sel ? 'border-[#1C1917] bg-[#FAF8F5]' : 'border-[#E7E3DC] hover:border-[#C5A880]'
                                        }`}
                                      >
                                        <span className="block text-xs font-semibold text-[#1C1917]">{p.label}</span>
                                        <span className="block font-mono text-[10px] text-[#A8A29E] mt-0.5">{p.sub}</span>
                                      </button>
                                    )
                                  })}
                                </div>
                                {sizeMode === 'custom' && (
                                  <div className="grid grid-cols-2 gap-2 animate-fade-in">
                                    {product.pricingMethod === 'PER_SQFT' ? (
                                      <>
                                        <label className="block">
                                          <span className="block text-[11px] text-[#78716C] mb-1">Length (ft)</span>
                                          <input
                                            type="number"
                                            min={1}
                                            step={0.5}
                                            value={custom.lengthFt}
                                            onChange={(e) => setCustom((c) => ({ ...c, lengthFt: e.target.value }))}
                                            className="w-full rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                                          />
                                        </label>
                                        <label className="block">
                                          <span className="block text-[11px] text-[#78716C] mb-1">Height (ft)</span>
                                          <input
                                            type="number"
                                            min={1}
                                            step={0.5}
                                            value={custom.heightFt}
                                            onChange={(e) => setCustom((c) => ({ ...c, heightFt: e.target.value }))}
                                            className="w-full rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                                          />
                                        </label>
                                      </>
                                    ) : (
                                      <label className="block col-span-2">
                                        <span className="block text-[11px] text-[#78716C] mb-1">Running length (ft)</span>
                                        <input
                                          type="number"
                                          min={1}
                                          step={0.5}
                                          value={custom.runningFt}
                                          onChange={(e) => setCustom((c) => ({ ...c, runningFt: e.target.value }))}
                                          className="w-full rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                                        />
                                      </label>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </li>
                  )
                })}

                {product.pricingMethod === 'CUSTOM_QUOTE' && (
                  <li className="rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] px-4 py-3.5 text-xs text-[#57534E]">
                    This is a bespoke design. Your designer will size and price it with you.
                  </li>
                )}
              </ol>

              {/* More options (collapsed) */}
              <div className="px-6 pb-6">
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  aria-expanded={showMore}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D3F] hover:text-[#1C1917] cursor-pointer"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMore ? 'rotate-180' : ''}`} />
                  {showMore ? 'Hide extra options' : `More options${product.options.length ? ` (${product.options.length})` : ''} & notes`}
                </button>
                {showMore && (
                  <div className="mt-3 space-y-3 animate-fade-in">
                    {product.options.map((opt) => {
                      const checked = optionIds.includes(opt.id)
                      return (
                        <label
                          key={opt.id}
                          className="flex items-start gap-2.5 p-3 rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setOptionIds((prev) =>
                                prev.includes(opt.id) ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                              )
                            }
                            className="mt-0.5 accent-[#1C1917]"
                          />
                          <span className="text-xs text-[#1C1917]">
                            <strong className="block">{opt.name}</strong>
                            {opt.description && <span className="text-[#78716C]">{opt.description}</span>}
                          </span>
                        </label>
                      )
                    })}
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Anything your designer should know about this piece…"
                      aria-label="Notes for your designer"
                      className="w-full rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#C5A880] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {product && (
          <div className="border-t border-[#F1ECE5] bg-[#FCFBF9] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3">
            <div className="flex items-center justify-between gap-3" aria-live="polite">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A8A29E]">Estimate</span>
              {estimating ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#78716C]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Calculating…
                </span>
              ) : estimateError ? (
                <span className="text-xs text-rose-700">{estimateError}</span>
              ) : isPriced ? (
                <span className="font-serif text-xl text-[#1C1917]">
                  {formatPaiseToInr(estimate.estimatedTotalPaise)}
                </span>
              ) : (
                <span className="text-xs text-[#57534E]">Priced by your designer after review</span>
              )}
            </div>
            {addError && (
              <p role="alert" className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-xl">
                {addError}
              </p>
            )}
            <button
              type="button"
              disabled={saving || mode === 'locked'}
              onClick={handleAdd}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] disabled:opacity-50 disabled:cursor-not-allowed text-[#FAF8F5] text-sm font-medium transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Adding…
                </>
              ) : mode === 'locked' ? (
                'Project already submitted'
              ) : mode === 'setup' ? (
                'Set up your home to save this design'
              ) : (
                <>
                  <Check className="w-4 h-4 text-[#C5A880]" /> Looks good — add to {roomLabel}
                </>
              )}
            </button>
          </div>
        )}
      </motion.aside>
    </>
  )
}
