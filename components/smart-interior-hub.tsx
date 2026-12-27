'use client'

import React, { useCallback, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  Calculator,
  Check,
  Compass,
  Loader2,
  MapPin,
  Ruler,
  ShieldCheck,
} from 'lucide-react'
import { BHK_CONFIGS, PROPERTY_TYPES } from '@/lib/interior/constants'
import { createGuestProjectApi, fetchPublicRooms } from '@/lib/interior/client/api'
import { BHK_CONFIG_LABELS, PROPERTY_TYPE_LABELS } from '@/lib/interior/client/formatters'
import type { BhkConfig, PropertyType, PublicRoomCategory } from '@/lib/interior/client/types'
import {
  HUB_HERO_VISUAL,
  HUB_ROOM_THUMBNAILS,
  PROPERTY_ICONS,
  STUDIO_INPUT_CLASS,
} from '@/lib/interior/client/studio-presets'
import { writeStoredProjectRef } from '@/components/interior-studio/interior-project-provider'
import { openEstimateSheet } from './bottom-sheet-form'

type HubTab = 'estimate' | 'room' | 'survey'

const TABS: Array<{ key: HubTab; label: string; shortLabel: string; icon: typeof Calculator }> = [
  { key: 'estimate', label: 'Instant Estimate', shortLabel: 'Estimate', icon: Calculator },
  { key: 'room', label: 'Room Planner', shortLabel: 'Rooms', icon: Compass },
  { key: 'survey', label: 'Consultation', shortLabel: 'Consult', icon: CalendarCheck2 },
]

const EDITABLE_PRESETS: Array<{
  label: string
  sub: string
  propertyType: PropertyType
  bhkConfig: BhkConfig
  carpetAreaSqft: number
}> = [
  { label: '2 BHK', sub: '1,100', propertyType: 'APARTMENT', bhkConfig: '2BHK', carpetAreaSqft: 1100 },
  { label: '3 BHK', sub: '1,650', propertyType: 'APARTMENT', bhkConfig: '3BHK', carpetAreaSqft: 1650 },
  { label: '4 BHK Villa', sub: '2,800', propertyType: 'VILLA', bhkConfig: '4BHK', carpetAreaSqft: 2800 },
]

const STAGE_PLATES = [HUB_HERO_VISUAL, ...HUB_ROOM_THUMBNAILS] as const
const SLIDER_MIN = 600
const SLIDER_MAX = 5000

const fieldLabel = 'block font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C6D3F]'
const inputBase = STUDIO_INPUT_CLASS

export function SmartInteriorHub() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<HubTab>('estimate')
  const [propertyType, setPropertyType] = useState<PropertyType>('APARTMENT')
  const [bhkConfig, setBhkConfig] = useState<BhkConfig>('3BHK')
  const [carpetAreaSqft, setCarpetAreaSqft] = useState<string>('1650')
  const [city, setCity] = useState<string>('Noida')

  const [activePlateIndex, setActivePlateIndex] = useState<number>(0)
  const [rooms, setRooms] = useState<PublicRoomCategory[]>([])
  const [selectedRoomId, setSelectedRoomId] = useState<string>('')
  const [roomLengthFt, setRoomLengthFt] = useState<string>('12')
  const [roomWidthFt, setRoomWidthFt] = useState<string>('10')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const roomsLoadedRef = useRef(false)

  const ensureRoomsLoaded = useCallback(() => {
    if (roomsLoadedRef.current) return
    roomsLoadedRef.current = true
    fetchPublicRooms(false)
      .then((list) => {
        setRooms(list)
        if (list.length > 0) setSelectedRoomId(list[0].id)
      })
      .catch(() => {
        roomsLoadedRef.current = false
      })
  }, [])

  const switchTab = (tab: HubTab) => {
    if (tab === 'room') ensureRoomsLoaded()
    setActiveTab(tab)
    setError(null)
  }

  const handleEstimateStart = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const area = Number(carpetAreaSqft)
    if (!Number.isFinite(area) || area <= 0 || area > 100_000) {
      setError('Please enter a valid carpet area in sq.ft.')
      return
    }
    if (city.trim().length < 2) {
      setError('Please enter your city.')
      return
    }

    setSubmitting(true)
    try {
      const bundle = await createGuestProjectApi({
        propertyDetails: { propertyType, bhkConfig, carpetAreaSqft: area, city: city.trim() },
      })
      writeStoredProjectRef({ projectId: bundle.project.id, projectCode: bundle.project.projectCode })
      router.push('/interior-studio/rooms')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start project. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRoomStart = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!selectedRoomId) {
      router.push('/interior-studio/rooms')
      return
    }

    const l = Number(roomLengthFt)
    const w = Number(roomWidthFt)
    const dims: Record<string, number> = {}
    if (Number.isFinite(l) && l > 0) dims.lengthFt = l
    if (Number.isFinite(w) && w > 0) dims.widthFt = w

    setSubmitting(true)
    try {
      const bundle = await createGuestProjectApi({
        propertyDetails: {
          propertyType,
          bhkConfig,
          carpetAreaSqft: Number(carpetAreaSqft) > 0 ? Number(carpetAreaSqft) : 1450,
          city: city.trim() || 'Noida',
        },
        initialRooms: [
          {
            roomCategoryId: selectedRoomId,
            dimensions: Object.keys(dims).length > 0 ? dims : null,
            sortOrder: 0,
          },
        ],
      })
      writeStoredProjectRef({ projectId: bundle.project.id, projectCode: bundle.project.projectCode })
      router.push(`/interior-studio/design?category=${selectedRoomId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start room planner.')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedRoomObj = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId]
  )

  const numericArea = Number(carpetAreaSqft)
  const clampedSliderArea = Number.isFinite(numericArea)
    ? Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, numericArea))
    : 1650
  const scaleRatio = (clampedSliderArea - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)

  const roomArea =
    Number(roomLengthFt) > 0 && Number(roomWidthFt) > 0
      ? Math.round(Number(roomLengthFt) * Number(roomWidthFt))
      : null

  const activePlate = STAGE_PLATES[activePlateIndex] ?? STAGE_PLATES[0]
  const stageImageSrc =
    activeTab === 'room' && selectedRoomObj?.image?.secureUrl
      ? selectedRoomObj.image.secureUrl
      : activePlate.src
  const stageImageAlt =
    activeTab === 'room' && selectedRoomObj
      ? selectedRoomObj.image?.altText || selectedRoomObj.name
      : activePlate.alt

  const activeTabIndex = TABS.findIndex((t) => t.key === activeTab)

  const plateHeadline =
    activeTab === 'estimate'
      ? `${BHK_CONFIG_LABELS[bhkConfig]} ${PROPERTY_TYPE_LABELS[propertyType]}`
      : activeTab === 'room'
      ? selectedRoomObj?.name || 'Single Room Studio'
      : 'Private Site Survey'

  const plateSubline =
    activeTab === 'estimate'
      ? `${Number.isFinite(numericArea) && numericArea > 0 ? numericArea.toLocaleString('en-IN') : '—'} sq.ft · ${city.trim() || 'Your City'}`
      : activeTab === 'room'
      ? roomArea
        ? `${roomLengthFt} × ${roomWidthFt} ft · ${roomArea.toLocaleString('en-IN')} sq.ft`
        : 'Custom room dimensions'
      : 'On-site laser measurement · NCR'

  return (
    <section
      id="interior-studio-hub"
      className="relative overflow-hidden bg-[#FAF8F5] py-20 sm:py-28"
    >
      {/* Subtle architectural drafting grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(214,207,197,0.42) 1px, transparent 1px), linear-gradient(to bottom, rgba(214,207,197,0.42) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 50%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 50%, black 35%, transparent 100%)',
        }}
      />

      <div className="relative max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Architectural Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-14">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-9 bg-[#C5A880]" />
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#8C6D3F]">
                Smart Interior Studio · Atelier Brief
              </p>
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.04] tracking-tight text-[#1C1917]">
              Plan your interior,{' '}
              <span className="italic text-[#8C6D3F]">beautifully considered.</span>
            </h2>
          </div>

          <div className="lg:max-w-sm lg:text-right space-y-2.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E7E3DC] bg-white text-[11px] font-mono uppercase tracking-[0.14em] text-[#57534E]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C5A880]" />
              No account · Live server pricing
            </span>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Configure your residence brief below to unlock room-by-room concepts, materials, and an
              indicative architectural estimate.
            </p>
          </div>
        </div>

        {/* Unified Architectural Atelier Table */}
        <div className="relative rounded-[28px] sm:rounded-[34px] border border-[#E7E3DC] bg-white shadow-[0_40px_90px_-50px_rgba(28,25,23,0.28)] overflow-hidden">
          {/* Corner architectural registration marks */}
          <span aria-hidden="true" className="hidden sm:block pointer-events-none absolute top-3.5 left-4 z-20 font-mono text-[11px] text-white/60 select-none">+</span>
          <span aria-hidden="true" className="hidden sm:block pointer-events-none absolute top-3.5 right-4 z-20 font-mono text-[11px] text-[#C5A880]/70 select-none">+</span>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* LEFT STAGE: Reactive Architectural Project Plate */}
            <div className="lg:col-span-5 relative min-h-[340px] sm:min-h-[400px] lg:min-h-[600px] bg-[#1C1917] overflow-hidden flex flex-col justify-between">
              {/* Live crossfade stage image */}
              <Image
                key={stageImageSrc}
                src={stageImageSrc}
                alt={stageImageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                quality={80}
                className="object-cover transition-opacity duration-500 animate-fade-in"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-[#141210]/20 to-[#141210]/45"
              />

              {/* Top Architectural Plate Header */}
              <div className="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-7 pt-5 sm:pt-7">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-white/90">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C5A880]" />
                  Plate {activeTab === 'room' ? 'RM' : activePlate.plate} ·{' '}
                  {activeTab === 'room' ? selectedRoomObj?.name || 'Room' : activePlate.label}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#1C1917]/75 border border-white/15 font-mono text-[9px] uppercase tracking-[0.16em] text-[#E8D4B8]">
                  8 Rooms · 24 Concepts
                </span>
              </div>

              {/* Bottom Live Architectural Dossier + Interactive Swatches + Scale Ruler */}
              <div className="relative z-10 px-5 sm:px-7 pb-5 sm:pb-7 space-y-4">
                {/* Interactive Room Plate Switcher */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2" role="group" aria-label="Preview space visuals">
                    {STAGE_PLATES.map((plate, idx) => {
                      const isSelected = activeTab !== 'room' && activePlateIndex === idx
                      return (
                        <button
                          key={plate.id}
                          type="button"
                          onClick={() => setActivePlateIndex(idx)}
                          aria-label={`Preview ${plate.label}`}
                          title={plate.label}
                          className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border transition-[transform,border-color,opacity] duration-200 transform-gpu cursor-pointer ${
                            isSelected
                              ? 'border-[#E8D4B8] scale-105 opacity-100 ring-2 ring-[#C5A880]/40'
                              : 'border-white/25 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <Image
                            src={plate.src}
                            alt={plate.label}
                            fill
                            sizes="44px"
                            quality={60}
                            className="object-cover"
                          />
                        </button>
                      )
                    })}
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-white/70">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C5A880]" />
                    Guest Session
                  </span>
                </div>

                {/* Live Brief Readout Card (crisp solid dark, zero blur stall) */}
                <div className="rounded-2xl bg-[#181512]/[0.90] border border-white/12 p-4 sm:p-5 text-white">
                  <div className="flex items-baseline justify-between gap-3 mb-1">
                    <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#C5A880]">
                      Live Project Brief
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/45">
                      Concept Reference
                    </span>
                  </div>
                  <p className="font-serif text-xl sm:text-2xl leading-tight text-[#FAF8F5] truncate">
                    {plateHeadline}
                  </p>
                  <p className="font-mono text-[11px] text-[#E8D4B8]/90 mt-1 truncate">
                    {plateSubline}
                  </p>

                  {/* Architectural Scale Ruler (GPU-composited) */}
                  <div className="mt-4 pt-3 border-t border-white/10">
                    <div className="relative h-2 flex items-center">
                      <div className="w-full h-px bg-white/20" />
                      <div
                        className="absolute left-0 top-1/2 -translate-y-1/2 h-[2px] w-full origin-left bg-gradient-to-r from-[#C5A880] to-[#E8D4B8] transition-transform duration-200 will-change-transform"
                        style={{ transform: `scaleX(${Math.max(0.06, Math.min(1, scaleRatio))})` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[9px] text-white/40 mt-1.5">
                      <span>600 SQ.FT</span>
                      <span>SCALE 1:100</span>
                      <span>5,000 SQ.FT</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT CONSOLE: Tactile Editorial Configurator */}
            <div className="lg:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:p-10 lg:border-l border-[#F1ECE5]">
              {/* Sculpted Floating Mode Rail */}
              <div className="mb-7 sm:mb-8">
                <div
                  role="tablist"
                  aria-label="Smart Interior Studio modes"
                  className="relative grid grid-cols-3 rounded-full bg-[#F4F0EA] p-1 border border-[#E7E3DC]/70"
                >
                  {/* GPU-composited sliding active pill */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full bg-white shadow-[0_2px_10px_-2px_rgba(28,25,23,0.12)] transition-transform duration-300 ease-out will-change-transform"
                    style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
                  />
                  {TABS.map((tab) => {
                    const Icon = tab.icon
                    const active = activeTab === tab.key
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchTab(tab.key)}
                        onMouseEnter={tab.key === 'room' ? ensureRoomsLoaded : undefined}
                        className={`relative z-10 flex items-center justify-center gap-2 py-2.5 px-2 sm:px-3 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          active ? 'text-[#1C1917]' : 'text-[#78716C] hover:text-[#1C1917]'
                        }`}
                      >
                        <Icon className={`hidden sm:block w-3.5 h-3.5 ${active ? 'text-[#8C6D3F]' : ''}`} />
                        <span className="sm:hidden">{tab.shortLabel}</span>
                        <span className="hidden sm:inline">{tab.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* TAB 1: INSTANT ESTIMATE */}
              {activeTab === 'estimate' && (
                <form onSubmit={handleEstimateStart} className="flex-1 flex flex-col justify-between space-y-6 animate-fade-in">
                  <div className="space-y-6">
                    {/* Property Type Tiles */}
                    <fieldset>
                      <legend className={`${fieldLabel} mb-2.5`}>01 · Property Type</legend>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {PROPERTY_TYPES.map((type) => {
                          const Icon = PROPERTY_ICONS[type]
                          const active = propertyType === type
                          return (
                            <button
                              key={type}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setPropertyType(type)}
                              className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition-[border-color,background-color,color] cursor-pointer ${
                                active
                                  ? 'border-[#1C1917] bg-[#FAF8F5] text-[#1C1917]'
                                  : 'border-[#E7E3DC] bg-white text-[#78716C] hover:border-[#C5A880] hover:text-[#1C1917]'
                              }`}
                            >
                              {active && (
                                <span
                                  aria-hidden="true"
                                  className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#C5A880]"
                                />
                              )}
                              <Icon className={`w-[17px] h-[17px] ${active ? 'text-[#8C6D3F]' : 'text-[#A8A29E]'}`} />
                              <span className="text-[11px] font-medium leading-tight">
                                {PROPERTY_TYPE_LABELS[type]}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>

                    {/* BHK Configuration Strip */}
                    <fieldset>
                      <legend className={`${fieldLabel} mb-2.5`}>02 · Configuration</legend>
                      <div className="flex flex-wrap gap-2">
                        {BHK_CONFIGS.map((b) => {
                          const active = bhkConfig === b
                          return (
                            <button
                              key={b}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setBhkConfig(b)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                                  : 'border-[#E7E3DC] bg-white text-[#57534E] hover:border-[#C5A880] hover:text-[#1C1917]'
                              }`}
                            >
                              {active && <Check className="w-3 h-3 text-[#E8D4B8]" />}
                              {BHK_CONFIG_LABELS[b]}
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>

                    {/* Carpet Area Interactive Slider + City */}
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="hubArea" className={fieldLabel}>
                          03 · Carpet Area &amp; Location
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {EDITABLE_PRESETS.map((preset) => {
                            const isPreset =
                              propertyType === preset.propertyType &&
                              bhkConfig === preset.bhkConfig &&
                              Number(carpetAreaSqft) === preset.carpetAreaSqft
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  setPropertyType(preset.propertyType)
                                  setBhkConfig(preset.bhkConfig)
                                  setCarpetAreaSqft(String(preset.carpetAreaSqft))
                                }}
                                className={`px-2.5 py-1 rounded-full border text-[10px] font-mono transition-colors cursor-pointer ${
                                  isPreset
                                    ? 'border-[#8C6D3F] bg-[#F1E9E2] text-[#1C1917]'
                                    : 'border-[#E7E3DC] bg-[#FAF8F5] text-[#78716C] hover:border-[#C5A880]'
                                }`}
                              >
                                {preset.label} · {preset.sub}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Hairline Architectural Area Slider */}
                      <div className="rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5]/75 px-4 py-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-[#78716C]">Drag to adjust approximate area</span>
                          <span className="font-serif text-lg text-[#1C1917] tabular-nums">
                            {Number.isFinite(numericArea) && numericArea > 0
                              ? `${numericArea.toLocaleString('en-IN')} sq.ft`
                              : '—'}
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Carpet area in square feet"
                          min={SLIDER_MIN}
                          max={SLIDER_MAX}
                          step={50}
                          value={clampedSliderArea}
                          onChange={(e) => setCarpetAreaSqft(e.target.value)}
                          className="w-full h-1.5 rounded-full appearance-none bg-[#E7E3DC] accent-[#1C1917] cursor-pointer"
                        />
                      </div>

                      {/* Exact Numeric Area + City Inputs */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="relative">
                          <Ruler className="w-4 h-4 text-[#8C6D3F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="hubArea"
                            type="number"
                            min={100}
                            max={100000}
                            value={carpetAreaSqft}
                            onChange={(e) => setCarpetAreaSqft(e.target.value)}
                            placeholder="1650"
                            className={`${inputBase} pl-11 pr-14`}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase text-[#A8A29E]">
                            sq.ft
                          </span>
                        </div>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-[#8C6D3F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="hubCity"
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Noida"
                            className={`${inputBase} pl-11`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Signature CTA Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#F1ECE5]">
                    <p className="text-[11px] text-[#78716C] max-w-[240px] leading-relaxed">
                      Indicative estimate confirmed after on-site laser measurement.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="group inline-flex items-center justify-center gap-3 pl-6 pr-2 py-2 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] disabled:opacity-60 text-[#FAF8F5] text-sm font-medium transition-colors shadow-[0_14px_34px_-14px_rgba(28,25,23,0.55)] cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {submitting
                          ? 'Opening Studio…'
                          : `Start ${BHK_CONFIG_LABELS[bhkConfig]} Plan`}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                        {submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ArrowRight className="w-4 h-4" />
                        )}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: ROOM PLANNER */}
              {activeTab === 'room' && (
                <form onSubmit={handleRoomStart} className="flex-1 flex flex-col justify-between space-y-6 animate-fade-in">
                  <div className="space-y-6">
                    <fieldset>
                      <legend className={`${fieldLabel} mb-2.5`}>01 · Choose a Space</legend>
                      {rooms.length === 0 ? (
                        <div className="rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] p-5 flex items-center justify-between gap-4">
                          <span className="text-sm text-[#57534E]">Loading curated rooms…</span>
                          <Link
                            href="/interior-studio/rooms"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D3F] hover:text-[#1C1917]"
                          >
                            Open Studio <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {rooms.slice(0, 8).map((r) => {
                            const active = selectedRoomId === r.id
                            return (
                              <button
                                key={r.id}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setSelectedRoomId(r.id)}
                                className={`group relative aspect-[4/3] rounded-2xl overflow-hidden border text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'border-[#1C1917] ring-2 ring-[#C5A880]/40'
                                    : 'border-[#E7E3DC] hover:border-[#C5A880]'
                                }`}
                              >
                                {r.image?.secureUrl && (
                                  <Image
                                    src={r.image.secureUrl}
                                    alt={r.image.altText || r.name}
                                    fill
                                    sizes="160px"
                                    quality={75}
                                    className="object-cover transition-transform duration-500 will-change-transform group-hover:scale-105"
                                  />
                                )}
                                <span className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/10 to-transparent" />
                                <span className="absolute left-2.5 bottom-2 right-2.5 text-[11px] font-medium text-white leading-tight">
                                  {r.name}
                                </span>
                                {active && (
                                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#1C1917] text-[#E8D4B8] flex items-center justify-center">
                                    <Check className="w-3 h-3" />
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </fieldset>

                    <div>
                      <span className={`${fieldLabel} mb-2.5`}>02 · Approximate Dimensions</span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 items-end">
                        <div className="relative">
                          <label htmlFor="hubRoomL" className="sr-only">
                            Length in feet
                          </label>
                          <input
                            id="hubRoomL"
                            type="number"
                            min={1}
                            max={500}
                            step={0.5}
                            value={roomLengthFt}
                            onChange={(e) => setRoomLengthFt(e.target.value)}
                            className={`${inputBase} pr-14`}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase text-[#A8A29E]">
                            L · ft
                          </span>
                        </div>
                        <div className="relative">
                          <label htmlFor="hubRoomW" className="sr-only">
                            Width in feet
                          </label>
                          <input
                            id="hubRoomW"
                            type="number"
                            min={1}
                            max={500}
                            step={0.5}
                            value={roomWidthFt}
                            onChange={(e) => setRoomWidthFt(e.target.value)}
                            className={`${inputBase} pr-14`}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase text-[#A8A29E]">
                            W · ft
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[#FAF8F5] border border-[#E7E3DC] px-4 py-2.5 flex items-center justify-between sm:block">
                          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8C6D3F] sm:block">
                            Floor Area
                          </span>
                          <span className="font-serif text-lg text-[#1C1917] tabular-nums">
                            {roomArea ? `${roomArea.toLocaleString('en-IN')} sq.ft` : '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#F1ECE5]">
                    <Link
                      href="/interior-studio"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D3F] hover:text-[#1C1917]"
                    >
                      Open full Studio <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="group inline-flex items-center justify-center gap-3 pl-6 pr-2 py-2 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] disabled:opacity-60 text-[#FAF8F5] text-sm font-medium transition-colors shadow-[0_14px_34px_-14px_rgba(28,25,23,0.55)] cursor-pointer whitespace-nowrap"
                    >
                      <span>{submitting ? 'Opening room…' : 'Explore Room Designs'}</span>
                      <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: CONSULTATION */}
              {activeTab === 'survey' && (
                <div className="flex-1 flex flex-col justify-between space-y-6 animate-fade-in">
                  <div className="space-y-6">
                    <div>
                      <span className={`${fieldLabel} mb-2`}>Private Atelier Consultation</span>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[#1C1917] leading-tight mb-2.5">
                        Speak with a project architect
                      </h3>
                      <p className="text-sm text-[#57534E] leading-relaxed max-w-lg">
                        Schedule an on-site laser measurement and a tailored walkthrough of materials,
                        spatial layouts, and your itemized bill of quantities.
                      </p>
                    </div>

                    <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { n: '01', t: 'Share brief', d: 'Property layout, rooms, and handover timeline.' },
                        { n: '02', t: 'Site survey', d: 'Precision on-site measurement at your convenience.' },
                        { n: '03', t: 'Atelier proposal', d: 'Curated materials, finishes, and transparent BOQ.' },
                      ].map((s) => (
                        <li key={s.n} className="rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5]/80 p-4">
                          <span className="font-mono text-[10px] tracking-[0.18em] text-[#8C6D3F]">{s.n}</span>
                          <p className="text-sm font-semibold text-[#1C1917] mt-2">{s.t}</p>
                          <p className="text-xs text-[#78716C] mt-1 leading-relaxed">{s.d}</p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-5 border-t border-[#F1ECE5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A8A29E]">
                      Noida · Gurgaon · Delhi NCR
                    </span>
                    <button
                      type="button"
                      onClick={() => openEstimateSheet()}
                      className="group inline-flex items-center justify-center gap-3 pl-6 pr-2 py-2 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] text-[#FAF8F5] text-sm font-medium transition-colors shadow-[0_14px_34px_-14px_rgba(28,25,23,0.55)] cursor-pointer whitespace-nowrap"
                    >
                      <span>Request a Consultation</span>
                      <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p role="alert" className="mt-4 text-xs text-rose-700 bg-rose-50 border border-rose-100 p-3 rounded-xl">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
