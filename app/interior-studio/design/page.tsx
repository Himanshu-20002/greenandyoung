'use client'

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  CircleDashed,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react'
import {
  fetchPublicProductDetail,
  fetchPublicProducts,
  fetchPublicRooms,
  prefetchPublicProductDetail,
} from '@/lib/interior/client/api'
import { PRICING_METHOD_LABELS } from '@/lib/interior/client/formatters'
import type {
  PublicProductSummary,
  PublicRoomCategory,
  RoomDimensions,
} from '@/lib/interior/client/types'
import { useInteriorProject } from '@/components/interior-studio/interior-project-provider'
import {
  ConfiguratorDrawer,
  type ConfiguratorSelectionPayload,
} from '@/components/interior-studio/configurator-drawer'
import { InteriorEmptyState, InteriorErrorState } from '@/components/interior-studio/studio-ui'

interface RailItem {
  key: string
  projectRoomId: string | null
  categoryId: string
  label: string
  image: string | null
  dimensions: RoomDimensions | null
  count: number
}

interface ToastState {
  message: string
  undoSelectionId?: string
}

export default function DesignWorkspacePage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <DesignWorkspace />
    </Suspense>
  )
}

function WorkspaceSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 animate-pulse">
      <div className="lg:col-span-8 xl:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] rounded-3xl bg-white border border-[#E7E3DC]" />
        ))}
      </div>
      <div className="hidden lg:block lg:col-span-4 xl:col-span-3 h-[480px] rounded-3xl bg-white border border-[#E7E3DC]" />
    </div>
  )
}

function DesignWorkspace() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { project, rooms, selections, estimate, loading, saving, isLocked, patchProject } =
    useInteriorProject()

  const [categories, setCategories] = useState<PublicRoomCategory[]>([])
  const [catsError, setCatsError] = useState<string | null>(null)
  const [productsByCat, setProductsByCat] = useState<Record<string, PublicProductSummary[]>>({})
  const [productsLoading, setProductsLoading] = useState(false)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [drawerProductId, setDrawerProductId] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const deepLinkHandled = useRef(false)

  const loadCategories = useCallback(() => {
    setCatsError(null)
    fetchPublicRooms(true)
      .then(setCategories)
      .catch((err) => setCatsError(err instanceof Error ? err.message : 'Unable to load rooms.'))
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  const railItems = useMemo<RailItem[]>(() => {
    if (project && rooms.length > 0) {
      return rooms.map((r) => {
        const cat = categoryById.get(r.roomCategoryId)
        return {
          key: r.id,
          projectRoomId: r.id,
          categoryId: r.roomCategoryId,
          label: r.customName || cat?.name || 'Room',
          image: cat?.image?.secureUrl ?? null,
          dimensions: r.dimensions ?? null,
          count: selections.filter((s) => s.projectRoomId === r.id).length,
        }
      })
    }
    // Browse mode: no saved rooms yet, show every published room category
    return categories.map((c) => ({
      key: `cat:${c.id}`,
      projectRoomId: null,
      categoryId: c.id,
      label: c.name,
      image: c.image?.secureUrl ?? null,
      dimensions: null,
      count: 0,
    }))
  }, [project, rooms, selections, categories, categoryById])

  const browseMode = !(project && rooms.length > 0)
  const active = railItems.find((r) => r.key === activeKey) ?? null

  // Resolve initial active room (deep links: ?room=, ?category=, ?product=)
  useEffect(() => {
    if (loading || railItems.length === 0 || deepLinkHandled.current) return
    deepLinkHandled.current = true

    const roomParam = searchParams.get('room')
    const categoryParam = searchParams.get('category')
    const productParam = searchParams.get('product')

    const byCategory = (catIdOrSlug: string) => {
      const cat = categories.find((c) => c.id === catIdOrSlug || c.slug === catIdOrSlug)
      return cat ? railItems.find((r) => r.categoryId === cat.id) : undefined
    }

    if (roomParam && railItems.some((r) => r.key === roomParam)) {
      setActiveKey(roomParam)
      return
    }
    if (categoryParam) {
      const match = byCategory(categoryParam)
      if (match) {
        setActiveKey(match.key)
        return
      }
    }
    if (productParam) {
      fetchPublicProductDetail(productParam)
        .then((detail) => {
          const match = railItems.find((r) => r.categoryId === detail.roomCategoryId)
          setActiveKey((match ?? railItems[0]).key)
          setDrawerProductId(detail.id)
        })
        .catch(() => setActiveKey(railItems[0].key))
      return
    }
    const firstUndesigned = railItems.find((r) => r.count === 0)
    setActiveKey((firstUndesigned ?? railItems[0]).key)
  }, [loading, railItems, categories, searchParams])

  // Keep the active key valid when the rail switches from browse mode to project rooms
  useEffect(() => {
    if (activeKey && !railItems.some((r) => r.key === activeKey) && railItems.length > 0) {
      setActiveKey(railItems[0].key)
    }
  }, [activeKey, railItems])

  // Lazy-load concepts for the active room category
  useEffect(() => {
    if (!active || productsByCat[active.categoryId]) return
    let cancelled = false
    setProductsLoading(true)
    fetchPublicProducts({ roomId: active.categoryId, limit: 40 })
      .then((res) => {
        if (!cancelled) setProductsByCat((prev) => ({ ...prev, [active.categoryId]: res.items }))
      })
      .catch(() => {
        if (!cancelled) setProductsByCat((prev) => ({ ...prev, [active.categoryId]: [] }))
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [active, productsByCat])

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])

  const flashSaved = () => {
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 2000)
  }

  const productIndex = useMemo(() => {
    const map = new Map<string, PublicProductSummary>()
    for (const list of Object.values(productsByCat)) for (const p of list) map.set(p.id, p)
    return map
  }, [productsByCat])

  const lineNameBySelection = useMemo(
    () =>
      new Map(
        (estimate?.lineItems ?? [])
          .filter((l) => l.selectionId)
          .map((l) => [l.selectionId as string, l.productName])
      ),
    [estimate]
  )

  const activeSelections = active?.projectRoomId
    ? selections.filter((s) => s.projectRoomId === active.projectRoomId)
    : []
  const addedProductIds = new Set(activeSelections.map((s) => String(s.productId)))
  const concepts = active ? productsByCat[active.categoryId] : undefined

  const designedCount = browseMode ? 0 : railItems.filter((r) => r.count > 0).length

  const handleAdd = async (payload: ConfiguratorSelectionPayload) => {
    if (!active) return
    if (!project) {
      router.push('/interior-studio/property')
      return
    }
    const previousIds = new Set(selections.map((s) => s.id))
    let roomId = active.projectRoomId

    if (!roomId) {
      const withRoom = await patchProject({
        addRooms: [{ roomCategoryId: active.categoryId, customName: active.label, sortOrder: rooms.length }],
      })
      roomId = withRoom.rooms.find((r) => !rooms.some((old) => old.id === r.id))?.id ?? null
      if (!roomId) throw new Error('Unable to create the room for this design.')
    }

    const bundle = await patchProject({
      addSelections: [{ projectRoomId: roomId, ...payload }],
    })
    const newSelection = bundle.selections.find((s) => !previousIds.has(s.id))
    const roomLabel = active.label

    setDrawerProductId(null)
    flashSaved()
    setToast({ message: `Added to ${roomLabel}`, undoSelectionId: newSelection?.id })

    // Auto-advance to the next room that still needs a design
    const nextRoom = bundle.rooms.find(
      (r) => r.id !== roomId && !bundle.selections.some((s) => s.projectRoomId === r.id)
    )
    setTimeout(() => setActiveKey(nextRoom ? nextRoom.id : roomId), 450)
  }

  const handleRemove = async (selectionId: string) => {
    try {
      await patchProject({ removeSelectionIds: [selectionId] })
      flashSaved()
    } catch {
      setToast({ message: 'Could not remove that design. Please try again.' })
    }
  }

  const handleUndo = async () => {
    if (!toast?.undoSelectionId) return
    const id = toast.undoSelectionId
    setToast(null)
    await handleRemove(id)
  }

  const closeDrawer = useCallback(() => setDrawerProductId(null), [])

  if (loading) return <WorkspaceSkeleton />
  if (catsError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <InteriorErrorState message={catsError} onRetry={loadCategories} />
      </div>
    )
  }
  if (categories.length === 0 && railItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <InteriorEmptyState
          title="No room designs are published yet"
          description="Our design catalogue is being prepared. Please check back shortly or contact our team for a consultation."
          actionLabel="Back to Studio Home"
          actionHref="/interior-studio"
        />
      </div>
    )
  }

  const drawerMode: 'save' | 'setup' | 'locked' = isLocked ? 'locked' : project ? 'save' : 'setup'
  const activeCategory = active ? categoryById.get(active.categoryId) : undefined

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 pb-32 lg:pb-12">
      {isLocked && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-[#C5A880]/40 bg-[#F1E9E2] px-5 py-3.5 text-sm text-[#1C1917]">
          <span className="inline-flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#8C6D3F]" />
            This project has been submitted and is now read-only.
          </span>
          <Link href="/interior-studio/review" className="text-xs font-semibold text-[#8C6D3F] underline underline-offset-4">
            View submission
          </Link>
        </div>
      )}

      {/* Full-width Step Header (aligned with Step 02 & Step 04) */}
      {active && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 lg:mb-10">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8C6D3F] mb-3">
              Step 03 · Design
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.1] text-[#1C1917] mb-2">
              {active.label}
            </h1>
            <p className="text-sm sm:text-base text-[#78716C]">
              {activeCategory?.description ?? 'Pick a concept to customise.'}
              {active.dimensions?.lengthFt && active.dimensions?.widthFt && (
                <span className="ml-2 font-mono text-[11px] text-[#A8A29E]">
                  · {active.dimensions.lengthFt} × {active.dimensions.widthFt} ft
                </span>
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#A8A29E] h-6 shrink-0" aria-live="polite">
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…
              </>
            ) : savedFlash ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Saved
              </>
            ) : null}
          </span>
        </div>
      )}

      {/* Mobile room chips */}
      <div className="lg:hidden -mx-4 px-4 mb-6 flex gap-2 overflow-x-auto no-scrollbar">
        {railItems.map((r) => {
          const isActive = r.key === activeKey
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => setActiveKey(r.key)}
              className={`flex-shrink-0 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E7E3DC] bg-white text-[#57534E]'
              }`}
            >
              {r.count > 0 ? (
                <Check className={`w-3.5 h-3.5 ${isActive ? 'text-[#E8D4B8]' : 'text-[#8C6D3F]'}`} />
              ) : (
                <CircleDashed className="w-3.5 h-3.5 opacity-60" />
              )}
              {r.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
        {/* Concepts for the active room (LEFT, consistent with Steps 02 & 04) */}
        <section className="lg:col-span-8 xl:col-span-9 min-w-0">
          {active && (
            <AnimatePresence mode="wait">
              <motion.div
                key={active.key}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {/* Already added in this room */}
                {activeSelections.length > 0 && (
                  <div className="mb-6 rounded-2xl border border-[#E7E3DC] bg-white p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D3F] mb-3">
                      In this room
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {activeSelections.map((s) => {
                        const prod = productIndex.get(String(s.productId))
                        return (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-2.5 rounded-full border border-[#E7E3DC] bg-[#FAF8F5] pl-1 pr-2 py-1"
                          >
                            <span className="relative w-7 h-7 rounded-full overflow-hidden bg-[#F1E9E2]">
                              {prod?.primaryImage?.secureUrl && (
                                <Image src={prod.primaryImage.secureUrl} alt="" fill sizes="28px" quality={60} className="object-cover" />
                              )}
                            </span>
                            <span className="text-xs font-medium text-[#1C1917]">
                              {prod?.name ?? lineNameBySelection.get(s.id) ?? 'Design'}
                            </span>
                            {!isLocked && (
                              <button
                                type="button"
                                onClick={() => void handleRemove(s.id)}
                                aria-label="Remove this design"
                                className="w-5 h-5 rounded-full flex items-center justify-center text-[#A8A29E] hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}

                {productsLoading && !concepts ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-pulse">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="aspect-[4/5] rounded-3xl bg-white border border-[#E7E3DC]" />
                    ))}
                  </div>
                ) : !concepts || concepts.length === 0 ? (
                  <InteriorEmptyState
                    title="No concepts published for this room yet"
                    description="Try another room from the list, or ask our design team for bespoke options."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {concepts.map((p, idx) => {
                      const added = addedProductIds.has(p.id)
                      return (
                        <motion.button
                          key={p.id}
                          type="button"
                          onClick={() => setDrawerProductId(p.id)}
                          onMouseEnter={() => prefetchPublicProductDetail(p.id)}
                          onFocus={() => prefetchPublicProductDetail(p.id)}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: idx * 0.05 }}
                          className={`group text-left rounded-[24px] bg-white border overflow-hidden transition-[transform,border-color,box-shadow] duration-300 transform-gpu [contain:layout_paint_style] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C5A880] ${
                            added
                              ? 'border-[#8C6D3F]'
                              : 'border-[#E7E3DC] hover:border-[#C5A880] hover:-translate-y-1 hover:shadow-[0_24px_48px_-28px_rgba(140,109,63,0.5)]'
                          }`}
                        >
                          <span className="relative block aspect-[4/3] bg-[#F1E9E2] overflow-hidden">
                            {p.primaryImage?.secureUrl ? (
                              <Image
                                src={p.primaryImage.secureUrl}
                                alt={p.primaryImage.altText || p.name}
                                fill
                                sizes="(max-width: 768px) 100vw, (max-width: 1280px) 40vw, 28vw"
                                quality={78}
                                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-[#8C6D3F]/60">
                                <Sparkles className="w-6 h-6" />
                              </span>
                            )}
                            {added && (
                              <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C1917] text-white text-[10px] font-medium">
                                <Check className="w-3 h-3 text-[#E8D4B8]" /> Added
                              </span>
                            )}
                          </span>
                          <span className="block p-5">
                            <span className="block font-serif text-lg text-[#1C1917] leading-snug mb-1.5">{p.name}</span>
                            <span className="block text-xs text-[#78716C] line-clamp-2 mb-4">{p.description}</span>
                            <span className="flex items-center justify-between gap-3">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[#A8A29E]">
                                {PRICING_METHOD_LABELS[p.pricingMethod]}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] group-hover:text-[#8C6D3F] whitespace-nowrap">
                                {added ? 'Add another' : 'Customise'}
                                <span className="w-7 h-7 rounded-full bg-[#F1E9E2] group-hover:bg-[#1C1917] group-hover:text-white flex items-center justify-center transition-colors">
                                  <Plus className="w-3.5 h-3.5" />
                                </span>
                              </span>
                            </span>
                          </span>
                        </motion.button>
                      )
                    })}
                  </div>
                )}

                <p className="mt-6 text-[11px] text-[#A8A29E]">
                  Images are AI-generated design concepts for reference, not completed client projects.
                </p>
              </motion.div>
            </AnimatePresence>
          )}
        </section>

        {/* Room rail (RIGHT, consistent with Steps 02 & 04) */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-28">
          <div className="rounded-[24px] border border-[#E7E3DC] bg-white overflow-hidden shadow-[0_30px_60px_-40px_rgba(28,25,23,0.35)]">
            <div className="px-6 pt-6 pb-5 border-b border-[#F1ECE5]">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C6D3F] mb-1">
                {browseMode ? 'Browse rooms' : 'Your rooms'}
              </p>
              {browseMode ? (
                <p className="text-sm text-[#57534E]">Explore concepts in any room.</p>
              ) : (
                <>
                  <p className="font-serif text-2xl text-[#1C1917]">
                    {designedCount} of {railItems.length} designed
                  </p>
                  <div className="mt-4 h-1.5 rounded-full bg-[#F1ECE5] overflow-hidden">
                    <div
                      className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#C5A880] to-[#8C6D3F] transition-transform duration-500 will-change-transform"
                      style={{ transform: `scaleX(${Math.min(1, designedCount / Math.max(1, railItems.length))})` }}
                    />
                  </div>
                </>
              )}
            </div>

            <nav aria-label="Rooms" className="p-2.5 max-h-[52vh] overflow-y-auto">
              {railItems.map((r) => {
                const isActive = r.key === activeKey
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setActiveKey(r.key)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isActive ? 'bg-[#1C1917] text-white' : 'hover:bg-[#FAF8F5] text-[#1C1917]'
                    }`}
                  >
                    <span className="relative w-11 h-11 rounded-xl overflow-hidden bg-[#F1E9E2] flex-shrink-0">
                      {r.image && <Image src={r.image} alt="" fill sizes="44px" quality={60} className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium truncate">{r.label}</span>
                      <span className={`block text-[11px] ${isActive ? 'text-white/60' : 'text-[#A8A29E]'}`}>
                        {browseMode
                          ? `${categoryById.get(r.categoryId)?.publishedProductCount ?? 0} concepts`
                          : r.count > 0
                          ? `${r.count} design${r.count > 1 ? 's' : ''} added`
                          : 'To design'}
                      </span>
                    </span>
                    {!browseMode &&
                      (r.count > 0 ? (
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center ${isActive ? 'bg-[#E8D4B8] text-[#1C1917]' : 'bg-[#8C6D3F] text-white'}`}>
                          <Check className="w-3 h-3" />
                        </span>
                      ) : (
                        <CircleDashed className={`w-5 h-5 ${isActive ? 'text-white/50' : 'text-[#D6D3D1]'}`} />
                      ))}
                  </button>
                )
              })}
            </nav>

            <div className="px-6 py-5 border-t border-[#F1ECE5] bg-[#FCFBF9] space-y-3">
              <Link
                href={project ? '/interior-studio/rooms' : '/interior-studio/property'}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D3F] hover:text-[#1C1917]"
              >
                <Pencil className="w-3.5 h-3.5" />
                {project ? 'Add or edit rooms' : 'Set up your home to save'}
              </Link>
              <Link
                href="/interior-studio/review"
                aria-disabled={selections.length === 0}
                className={`group w-full inline-flex items-center justify-between gap-2 pl-5 pr-1.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  selections.length === 0
                    ? 'pointer-events-none bg-[#E7E3DC] text-[#A8A29E]'
                    : 'bg-[#1C1917] hover:bg-[#2F2A27] text-[#FAF8F5]'
                }`}
              >
                <span>Review {selections.length > 0 ? `(${selections.length})` : ''}</span>
                <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile bottom dock */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/[0.97] border-t border-[#E7E3DC] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[#A8A29E]">
            {browseMode ? 'Browsing' : `${designedCount}/${railItems.length} rooms designed`}
          </span>
          <span className="text-sm font-semibold text-[#1C1917]">
            {selections.length} design{selections.length === 1 ? '' : 's'} added
          </span>
        </div>
        <Link
          href="/interior-studio/review"
          aria-disabled={selections.length === 0}
          className={`px-5 py-2.5 rounded-full text-xs font-medium ${
            selections.length === 0 ? 'pointer-events-none bg-[#E7E3DC] text-[#A8A29E]' : 'bg-[#1C1917] text-[#FAF8F5]'
          }`}
        >
          Review
        </Link>
      </div>

      {/* Undo toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed z-[70] left-1/2 -translate-x-1/2 bottom-24 lg:bottom-8 inline-flex items-center gap-4 rounded-full bg-[#1C1917] text-white pl-5 pr-2 py-2 shadow-2xl"
          >
            <span className="inline-flex items-center gap-2 text-sm">
              <Check className="w-4 h-4 text-[#E8D4B8]" />
              {toast.message}
            </span>
            {toast.undoSelectionId && (
              <button
                type="button"
                onClick={() => void handleUndo()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" /> Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <ConfiguratorDrawer
        productId={drawerProductId}
        roomLabel={active?.label ?? 'this room'}
        roomDimensions={active?.dimensions}
        mode={drawerMode}
        saving={saving}
        onClose={closeDrawer}
        onAdd={handleAdd}
      />
    </div>
  )
}
