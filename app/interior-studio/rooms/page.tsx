'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Check,
  ChevronDown,
  LayoutGrid,
  Loader2,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { fetchPublicRooms } from '@/lib/interior/client/api'
import type { PublicRoomCategory } from '@/lib/interior/client/types'
import { useInteriorProject } from '@/components/interior-studio/interior-project-provider'
import {
  InteriorEmptyState,
  InteriorErrorState,
  StudioSkeletonGrid,
} from '@/components/interior-studio/studio-ui'

interface DraftRoomEntry {
  localKey: string
  existingId?: string
  roomCategoryId: string
  customName: string
  lengthFt: string
  widthFt: string
  heightFt: string
}

export default function RoomSelectionPage() {
  const router = useRouter()
  const { project, rooms: savedRooms, saving, isLocked, patchProject } = useInteriorProject()
  const [categories, setCategories] = useState<PublicRoomCategory[]>([])
  const [loadingCats, setLoadingCats] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [selectedEntries, setSelectedEntries] = useState<DraftRoomEntry[]>([])
  const [expandedKey, setExpandedKey] = useState<string | null>(null)

  const loadCategories = async () => {
    setLoadingCats(true)
    setLoadError(null)
    try {
      setCategories(await fetchPublicRooms(true))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load room categories.')
    } finally {
      setLoadingCats(false)
    }
  }

  useEffect(() => {
    void loadCategories()
  }, [])

  useEffect(() => {
    if (savedRooms.length > 0 && selectedEntries.length === 0) {
      setSelectedEntries(
        savedRooms.map((r) => ({
          localKey: r.id,
          existingId: r.id,
          roomCategoryId: r.roomCategoryId,
          customName: r.customName || '',
          lengthFt: r.dimensions?.lengthFt != null ? String(r.dimensions.lengthFt) : '',
          widthFt: r.dimensions?.widthFt != null ? String(r.dimensions.widthFt) : '',
          heightFt: r.dimensions?.heightFt != null ? String(r.dimensions.heightFt) : '',
        }))
      )
    }
  }, [savedRooms, selectedEntries.length])

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const countByCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of selectedEntries) map.set(e.roomCategoryId, (map.get(e.roomCategoryId) ?? 0) + 1)
    return map
  }, [selectedEntries])

  const addRoomCategory = (cat: PublicRoomCategory) => {
    const existingCount = countByCategory.get(cat.id) ?? 0
    setSelectedEntries((prev) => [
      ...prev,
      {
        localKey: `${cat.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roomCategoryId: cat.id,
        customName: existingCount > 0 ? `${cat.name} ${existingCount + 1}` : cat.name,
        lengthFt: '',
        widthFt: '',
        heightFt: '',
      },
    ])
  }

  const removeOneOfCategory = (catId: string) => {
    setSelectedEntries((prev) => {
      const idx = prev.map((e) => e.roomCategoryId).lastIndexOf(catId)
      if (idx < 0) return prev
      return prev.filter((_, i) => i !== idx)
    })
  }

  const removeEntry = (localKey: string) => {
    setSelectedEntries((prev) => prev.filter((e) => e.localKey !== localKey))
  }

  const updateEntryField = (
    localKey: string,
    field: 'customName' | 'lengthFt' | 'widthFt' | 'heightFt',
    value: string
  ) => {
    setSelectedEntries((prev) =>
      prev.map((e) => (e.localKey === localKey ? { ...e, [field]: value } : e))
    )
  }

  const buildDimensions = (entry: DraftRoomEntry) => {
    const dims: Record<string, number> = {}
    const l = Number(entry.lengthFt)
    const w = Number(entry.widthFt)
    const h = Number(entry.heightFt)
    if (entry.lengthFt.trim() && Number.isFinite(l) && l > 0) dims.lengthFt = l
    if (entry.widthFt.trim() && Number.isFinite(w) && w > 0) dims.widthFt = w
    if (entry.heightFt.trim() && Number.isFinite(h) && h > 0) dims.heightFt = h
    return Object.keys(dims).length > 0 ? dims : null
  }

  const handleContinue = async () => {
    setSubmitError(null)
    if (selectedEntries.length === 0) {
      setSubmitError('Select at least one room to continue.')
      return
    }
    if (!project) {
      router.push(`/interior-studio/design?category=${selectedEntries[0].roomCategoryId}`)
      return
    }
    if (isLocked) {
      router.push('/interior-studio/review')
      return
    }

    const keptExistingIds = new Set(
      selectedEntries.map((e) => e.existingId).filter((id): id is string => Boolean(id))
    )
    const removeRoomIds = savedRooms.filter((r) => !keptExistingIds.has(r.id)).map((r) => r.id)
    const addRooms = selectedEntries
      .filter((e) => !e.existingId)
      .map((e, idx) => ({
        roomCategoryId: e.roomCategoryId,
        customName: e.customName.trim() || null,
        dimensions: buildDimensions(e),
        sortOrder: idx,
      }))
    const updateRooms = selectedEntries
      .filter((e): e is DraftRoomEntry & { existingId: string } => Boolean(e.existingId))
      .map((e, idx) => ({
        id: e.existingId,
        customName: e.customName.trim() || null,
        dimensions: buildDimensions(e),
        sortOrder: idx,
      }))

    try {
      await patchProject({
        ...(addRooms.length > 0 ? { addRooms } : {}),
        ...(updateRooms.length > 0 ? { updateRooms } : {}),
        ...(removeRoomIds.length > 0 ? { removeRoomIds } : {}),
      })
      router.push('/interior-studio/design')
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save selected rooms.')
    }
  }

  const totalDesigns = categories.reduce((sum, c) => sum + (c.publishedProductCount ?? 0), 0)
  const selectedCategoryCount = countByCategory.size

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 pb-32 lg:pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8C6D3F] mb-3">
            Step 02 · Room Selection
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.1] text-[#1C1917] mb-3">
            Choose the rooms you want to design
          </h1>
          <p className="text-sm sm:text-base text-[#78716C]">
            Tap a room to add it. Use the stepper for repeatable spaces like multiple bedrooms.
            {!project && (
              <>
                {' '}
                <Link
                  href="/interior-studio/property"
                  className="text-[#8C6D3F] underline underline-offset-4 hover:text-[#1C1917]"
                >
                  Set up your property first
                </Link>{' '}
                to save your selection.
              </>
            )}
          </p>
        </div>

        {!loadingCats && categories.length > 0 && (
          <div className="hidden lg:flex items-stretch rounded-2xl border border-[#E7E3DC] bg-white divide-x divide-[#F1ECE5]">
            <div className="px-6 py-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#A8A29E]">Rooms</span>
              <span className="font-serif text-2xl text-[#1C1917]">{categories.length}</span>
            </div>
            <div className="px-6 py-3.5">
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#A8A29E]">Concepts</span>
              <span className="font-serif text-2xl text-[#1C1917]">{totalDesigns}</span>
            </div>
            <div className="px-6 py-3.5 bg-[#FAF8F5] rounded-r-2xl">
              <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D3F]">Selected</span>
              <span className="font-serif text-2xl text-[#1C1917]">{selectedEntries.length}</span>
            </div>
          </div>
        )}
      </div>

      {loadingCats ? (
        <StudioSkeletonGrid count={8} />
      ) : loadError ? (
        <InteriorErrorState message={loadError} onRetry={loadCategories} />
      ) : categories.length === 0 ? (
        <InteriorEmptyState
          title="No active room categories configured yet"
          description="Our design studio catalogue is being updated. Please check back shortly or contact our team directly for a consultation."
          actionLabel="Back to Studio Home"
          actionHref="/interior-studio"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
          {/* Room grid */}
          <div className="lg:col-span-8 xl:col-span-9 grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
            {categories.map((cat) => {
              const count = countByCategory.get(cat.id) ?? 0
              const selected = count > 0
              return (
                <article
                  key={cat.id}
                  className={`group relative flex flex-col rounded-2xl sm:rounded-[22px] bg-white border overflow-hidden transition-[transform,border-color,box-shadow] duration-300 transform-gpu [contain:layout_paint_style] ${
                    selected
                      ? 'border-[#1C1917] shadow-[0_20px_40px_-24px_rgba(28,25,23,0.45)]'
                      : 'border-[#E7E3DC] hover:border-[#C5A880] hover:shadow-[0_20px_40px_-28px_rgba(140,109,63,0.45)] hover:-translate-y-0.5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => (selected ? undefined : addRoomCategory(cat))}
                    aria-label={selected ? `${cat.name} selected` : `Add ${cat.name}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1E9E2] text-left cursor-pointer"
                  >
                    {cat.image?.secureUrl ? (
                      <Image
                        src={cat.image.secureUrl}
                        alt={cat.image.altText || cat.name}
                        fill
                        sizes="(max-width: 1280px) 50vw, 25vw"
                        quality={78}
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-[#8C6D3F]/60">
                        <Sparkles className="w-6 h-6" />
                      </span>
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/70 via-[#1C1917]/0 to-transparent" />

                    {/* Selection indicator */}
                    <span
                      className={`absolute top-2 right-2 sm:top-3 sm:right-3 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border transition-[transform,background-color,border-color,color] ${
                        selected
                          ? 'bg-[#1C1917] border-[#1C1917] text-white scale-100'
                          : 'bg-white/90 border-white text-[#1C1917] scale-95 group-hover:scale-100'
                      }`}
                    >
                      {selected ? <Check className="w-3.5 h-3.5 text-[#E8D4B8]" /> : <Plus className="w-3.5 h-3.5" />}
                    </span>

                    {typeof cat.publishedProductCount === 'number' && (
                      <span className="absolute top-2 left-2 sm:top-3 sm:left-3 inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-white/95 text-[9px] sm:text-[10px] font-medium text-[#1C1917]">
                        <LayoutGrid className="w-3 h-3 text-[#8C6D3F]" />
                        {cat.publishedProductCount}
                        <span className="hidden sm:inline">concepts</span>
                      </span>
                    )}

                    <span className="absolute left-3 right-3 bottom-2.5 sm:left-4 sm:right-4 sm:bottom-3.5 font-serif text-base sm:text-xl text-white leading-tight">
                      {cat.name}
                    </span>
                  </button>

                  <div className="flex flex-col flex-1 p-2.5 sm:p-4">
                    <p className="hidden sm:block text-xs text-[#78716C] leading-relaxed line-clamp-2 mb-4">
                      {cat.description}
                    </p>

                    <div className="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                      {selected ? (
                        <div className="w-full sm:w-auto inline-flex items-center justify-between rounded-full border border-[#1C1917] bg-[#1C1917] text-white">
                          <button
                            type="button"
                            onClick={() => removeOneOfCategory(cat.id)}
                            aria-label={`Remove one ${cat.name}`}
                            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={() => addRoomCategory(cat)}
                            aria-label={`Add another ${cat.name}`}
                            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addRoomCategory(cat)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-[#E7E3DC] bg-[#FAF8F5] hover:border-[#1C1917] hover:bg-white text-xs font-medium text-[#1C1917] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#8C6D3F] shrink-0" />
                          Add room
                        </button>
                      )}

                      <Link
                        href={`/interior-studio/design?category=${cat.id}`}
                        className="inline-flex items-center justify-center sm:justify-start gap-1 text-[11px] sm:text-xs font-medium text-[#8C6D3F] hover:text-[#1C1917] whitespace-nowrap shrink-0"
                      >
                        View designs
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Sticky summary */}
          <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-28">
            <div className="rounded-[24px] border border-[#E7E3DC] bg-white overflow-hidden shadow-[0_30px_60px_-40px_rgba(28,25,23,0.35)]">
              <div className="px-6 pt-6 pb-5 border-b border-[#F1ECE5]">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C6D3F]">Your spaces</p>
                  <span className="text-[11px] text-[#A8A29E]">
                    {selectedCategoryCount} of {categories.length} room types
                  </span>
                </div>
                <h2 className="font-serif text-2xl text-[#1C1917]">
                  {selectedEntries.length > 0
                    ? `${selectedEntries.length} room${selectedEntries.length > 1 ? 's' : ''} selected`
                    : 'No rooms yet'}
                </h2>
                <div className="mt-4 h-1.5 rounded-full bg-[#F1ECE5] overflow-hidden">
                  <div
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#C5A880] to-[#8C6D3F] transition-transform duration-500 will-change-transform"
                    style={{ transform: `scaleX(${Math.min(1, selectedCategoryCount / Math.max(1, categories.length))})` }}
                  />
                </div>
              </div>

              <div className="max-h-[46vh] overflow-y-auto">
                {selectedEntries.length === 0 ? (
                  <div className="px-6 py-10 text-center">
                    <div className="w-11 h-11 mx-auto rounded-full bg-[#F1E9E2] text-[#8C6D3F] flex items-center justify-center mb-3">
                      <Plus className="w-5 h-5" />
                    </div>
                    <p className="text-sm text-[#78716C]">Tap any room card to start building your space list.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F4F0EA]">
                    {selectedEntries.map((entry) => {
                      const cat = categoryById.get(entry.roomCategoryId)
                      const expanded = expandedKey === entry.localKey
                      const hasDims = Boolean(entry.lengthFt || entry.widthFt || entry.heightFt)
                      return (
                        <li key={entry.localKey} className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="relative w-12 h-10 rounded-lg overflow-hidden bg-[#F1E9E2] flex-shrink-0">
                              {cat?.image?.secureUrl && (
                                <Image src={cat.image.secureUrl} alt="" fill sizes="48px" quality={60} className="object-cover" />
                              )}
                            </span>
                            <input
                              type="text"
                              value={entry.customName}
                              onChange={(e) => updateEntryField(entry.localKey, 'customName', e.target.value)}
                              aria-label="Room label"
                              className="min-w-0 flex-1 bg-transparent border-0 border-b border-transparent hover:border-[#E7E3DC] focus:border-[#C5A880] px-0 py-1 text-sm font-medium text-[#1C1917] focus:outline-none focus:ring-0"
                            />
                            <button
                              type="button"
                              onClick={() => setExpandedKey(expanded ? null : entry.localKey)}
                              aria-expanded={expanded}
                              aria-label="Edit dimensions"
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                hasDims ? 'text-[#8C6D3F]' : 'text-[#A8A29E]'
                              } hover:bg-[#FAF8F5]`}
                            >
                              <Ruler className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeEntry(entry.localKey)}
                              aria-label={`Remove ${entry.customName || 'room'}`}
                              className="p-1.5 rounded-lg text-[#A8A29E] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {expanded && (
                            <div className="mt-3 grid grid-cols-3 gap-2 animate-fade-in">
                              {(['lengthFt', 'widthFt', 'heightFt'] as const).map((field) => (
                                <label key={field} className="block">
                                  <span className="block font-mono text-[9px] uppercase tracking-wider text-[#A8A29E] mb-1">
                                    {field === 'lengthFt' ? 'Length' : field === 'widthFt' ? 'Width' : 'Height'} (ft)
                                  </span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={500}
                                    step={0.5}
                                    value={entry[field]}
                                    onChange={(e) => updateEntryField(entry.localKey, field, e.target.value)}
                                    placeholder="—"
                                    className="w-full rounded-lg border border-[#E7E3DC] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#C5A880] focus:bg-white focus:outline-none"
                                  />
                                </label>
                              ))}
                            </div>
                          )}
                          {!expanded && hasDims && (
                            <button
                              type="button"
                              onClick={() => setExpandedKey(entry.localKey)}
                              className="mt-1.5 ml-[60px] inline-flex items-center gap-1 font-mono text-[10px] text-[#A8A29E] hover:text-[#8C6D3F] cursor-pointer"
                            >
                              {[entry.lengthFt, entry.widthFt, entry.heightFt].filter(Boolean).join(' × ')} ft
                              <ChevronDown className="w-3 h-3" />
                            </button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <div className="px-6 py-5 border-t border-[#F1ECE5] bg-[#FCFBF9] space-y-3">
                {submitError && (
                  <p role="alert" className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl">
                    {submitError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={saving || selectedEntries.length === 0}
                  onClick={handleContinue}
                  className="group w-full inline-flex items-center justify-between gap-2 pl-6 pr-2 py-2 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] disabled:bg-[#D6D3D1] disabled:cursor-not-allowed text-[#FAF8F5] text-sm font-medium transition-colors cursor-pointer"
                >
                  <span>{saving ? 'Saving rooms…' : 'Continue to Designs'}</span>
                  <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  </span>
                </button>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#A8A29E]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Dimensions are optional · edit anytime
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile bottom bar keeps Continue reachable without scrolling past every card */}
      {!loadingCats && categories.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/[0.97] border-t border-[#E7E3DC] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {submitError && (
            <p role="alert" className="mb-2 text-xs text-rose-700">
              {submitError}
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#A8A29E]">Your spaces</span>
              <span className="block text-sm font-semibold text-[#1C1917] truncate">
                {selectedEntries.length > 0
                  ? `${selectedEntries.length} room${selectedEntries.length > 1 ? 's' : ''} selected`
                  : 'Tap a room to add it'}
              </span>
            </div>
            <button
              type="button"
              disabled={saving || selectedEntries.length === 0}
              onClick={handleContinue}
              className="flex-shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1C1917] disabled:bg-[#D6D3D1] text-[#FAF8F5] text-sm font-medium cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Continue
              {!saving && <ArrowRight className="w-4 h-4 text-[#C5A880]" />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
