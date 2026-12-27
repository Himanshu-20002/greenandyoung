'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Sparkles, ChevronLeft, ChevronRight, Home, BedDouble, Utensils } from 'lucide-react'

export interface SlideItem {
  id: string
  roomIndex: number
  roomType: string
  roomTitle: string
  roomTag: string
  label: string
  isAfter: boolean
  image: string
}

// 6 Permanent Slides: Mounted once in the DOM, never swapped or re-rendered
export const SIX_SLIDES: SlideItem[] = [
  // Room 0: Penthouse Living Lounge (Scroll-Scrubbed)
  {
    id: 'living-before',
    roomIndex: 0,
    roomType: 'Living Lounge',
    roomTitle: 'Penthouse Living Lounge',
    roomTag: 'Living Lounge Design',
    label: 'Before: Empty Room',
    isAfter: false,
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385123/green-and-young/transformations/living-before.jpg',
  },
  {
    id: 'living-after',
    roomIndex: 0,
    roomType: 'Living Lounge',
    roomTitle: 'Penthouse Living Lounge',
    roomTag: 'Living Lounge Design',
    label: 'After: Luxury Living Room',
    isAfter: true,
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385123/green-and-young/transformations/living-after.jpg',
  },
  // Room 1: Bespoke Master Bedroom Suite
  {
    id: 'bedroom-before',
    roomIndex: 1,
    roomType: 'Master Suite',
    roomTitle: 'Bespoke Master Bedroom Suite',
    roomTag: 'Master Bedroom Design',
    label: 'Before: Empty Space',
    isAfter: false,
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/transformations/bedroom-before.jpg',
  },
  {
    id: 'bedroom-after',
    roomIndex: 1,
    roomType: 'Master Suite',
    roomTitle: 'Bespoke Master Bedroom Suite',
    roomTag: 'Master Bedroom Design',
    label: 'After: Finished Bedroom',
    isAfter: true,
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/transformations/bedroom-after.jpg',
  },
  // Room 2: German Modular Island Kitchen
  {
    id: 'kitchen-before',
    roomIndex: 2,
    roomType: 'Modular Kitchen',
    roomTitle: 'German Modular Island Kitchen',
    roomTag: 'Modular Kitchen Design',
    label: 'Before: Raw Space',
    isAfter: false,
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385123/green-and-young/transformations/kitchen-before.jpg',
  },
  {
    id: 'kitchen-after',
    roomIndex: 2,
    roomType: 'Modular Kitchen',
    roomTitle: 'German Modular Island Kitchen',
    roomTag: 'Modular Kitchen Design',
    label: 'After: Modular Kitchen',
    isAfter: true,
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385123/green-and-young/transformations/kitchen-after.jpg',
  },
]

const ROOM_TABS = [
  { id: 'living', roomType: 'Living Lounge', icon: Home },
  { id: 'bedroom', roomType: 'Master Suite', icon: BedDouble },
  { id: 'kitchen', roomType: 'Modular Kitchen', icon: Utensils },
]

export function BeforeAfter({ initialImages }: { initialImages?: any[] } = {}) {
  const [activeRoomIndex, setActiveRoomIndex] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  // Direct DOM Refs for locked 120 FPS pure-GPU compositor transforms (0 React re-renders during scroll)
  const runwayRef = useRef<HTMLElement>(null)
  const layerWrapRefs = useRef<(HTMLDivElement | null)[]>([])
  const layerInnerRefs = useRef<(HTMLDivElement | null)[]>([])
  const dividerWrapRef = useRef<HTMLDivElement>(null)
  const titleTextRef = useRef<HTMLSpanElement>(null)
  const titleTagRef = useRef<HTMLSpanElement>(null)
  const scrollHintRef = useRef<HTMLSpanElement>(null)

  const activeRoomRef = useRef<number>(0)
  const scrollPosRef = useRef<number>(100)
  const scrollLineOpacityRef = useRef<number>(0)
  const lastRenderedRef = useRef<{ room: number; pos: number; op: number }>({
    room: -1,
    pos: -1,
    op: -1,
  })
  const autoRafRef = useRef<number | null>(null)
  const isVisibleRef = useRef<boolean>(false)

  // Pre-warm and off-main-thread decode remaining room images when CPU is idle
  useEffect(() => {
    const warmUpImages = () => {
      for (let i = 2; i < SIX_SLIDES.length; i++) {
        const img = new window.Image()
        img.decoding = 'async'
        img.src = SIX_SLIDES[i].image
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {})
        }
      }
    }
    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        ;(window as any).requestIdleCallback(warmUpImages, { timeout: 2000 })
      } else {
        setTimeout(warmUpImages, 1000)
      }
    }
  }, [])

  // Pure GPU translate3d wipe with epsilon guard (zero clip-path, zero layout triggers, zero redundant writes)
  const applyWipe = useCallback((roomIdx: number, percent: number, lineOpacity: number) => {
    const clamped = Math.max(0, Math.min(100, percent))
    const clampedOp = Math.max(0, Math.min(1, lineOpacity))
    const prev = lastRenderedRef.current

    if (
      prev.room === roomIdx &&
      Math.abs(prev.pos - clamped) < 0.02 &&
      Math.abs(prev.op - clampedOp) < 0.01
    ) {
      return
    }
    prev.room = roomIdx
    prev.pos = clamped
    prev.op = clampedOp

    const afterIdx = roomIdx * 2 + 1
    const afterWrap = layerWrapRefs.current[afterIdx]
    const afterInner = layerInnerRefs.current[afterIdx]

    if (afterWrap && afterInner) {
      afterWrap.style.transform = `translate3d(${clamped}%, 0, 0)`
      afterInner.style.transform = `translate3d(${-clamped}%, 0, 0)`
    }
    if (dividerWrapRef.current) {
      dividerWrapRef.current.style.transform = `translate3d(${clamped}%, 0, 0)`
      dividerWrapRef.current.style.opacity = `${clampedOp}`
    }
  }, [])

  // Mount only active room layers; display:none + willChange:auto on inactive rooms (~6x less GPU VRAM on mobile)
  const mountRoomLayers = useCallback((roomIdx: number) => {
    const beforeIdx = roomIdx * 2
    const afterIdx = roomIdx * 2 + 1
    lastRenderedRef.current.room = -1

    for (let i = 0; i < SIX_SLIDES.length; i++) {
      const wrap = layerWrapRefs.current[i]
      const inner = layerInnerRefs.current[i]
      if (!wrap || !inner) continue

      if (i === beforeIdx) {
        wrap.style.display = 'block'
        wrap.style.zIndex = '1'
        wrap.style.willChange = 'auto'
        inner.style.willChange = 'auto'
        wrap.style.transform = 'translate3d(0%, 0, 0)'
        inner.style.transform = 'translate3d(0%, 0, 0)'
      } else if (i === afterIdx) {
        wrap.style.display = 'block'
        wrap.style.zIndex = '2'
        wrap.style.willChange = 'transform'
        inner.style.willChange = 'transform'
      } else {
        wrap.style.display = 'none'
        wrap.style.zIndex = '0'
        wrap.style.willChange = 'auto'
        inner.style.willChange = 'auto'
      }
    }

    const slide = SIX_SLIDES[beforeIdx]
    if (titleTextRef.current) titleTextRef.current.textContent = slide.roomTitle
    if (titleTagRef.current) titleTagRef.current.textContent = `• ${slide.roomTag}`
  }, [])

  const stopAutoSweep = useCallback(() => {
    if (autoRafRef.current !== null) {
      cancelAnimationFrame(autoRafRef.current)
      autoRafRef.current = null
    }
  }, [])

  // Smooth rAF auto-sweep for Master Suite (Room 1) & Modular Kitchen (Room 2) when manually selected
  const startAutoSweepForRoom = useCallback(
    (roomIdx: number) => {
      stopAutoSweep()
      let phase: 'REVEAL' | 'HOLD_AFTER' | 'RESET' | 'HOLD_BEFORE' = 'REVEAL'
      let phaseStart = performance.now()

      const easeInOutCubic = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

      const tick = (now: number) => {
        if (activeRoomRef.current !== roomIdx || !isVisibleRef.current) {
          autoRafRef.current = null
          return
        }

        const elapsed = now - phaseStart

        if (phase === 'REVEAL') {
          const p = Math.min(1, elapsed / 3200)
          const pos = 100 - easeInOutCubic(p) * 100
          const lineOp = p < 0.08 ? p / 0.08 : p > 0.92 ? (1 - p) / 0.08 : 1
          applyWipe(roomIdx, pos, lineOp)
          if (p >= 1) {
            phase = 'HOLD_AFTER'
            phaseStart = now
          }
        } else if (phase === 'HOLD_AFTER') {
          applyWipe(roomIdx, 0, 0)
          if (elapsed >= 1800) {
            phase = 'RESET'
            phaseStart = now
          }
        } else if (phase === 'RESET') {
          const p = Math.min(1, elapsed / 2600)
          const pos = easeInOutCubic(p) * 100
          const lineOp = p < 0.08 ? p / 0.08 : p > 0.92 ? (1 - p) / 0.08 : 1
          applyWipe(roomIdx, pos, lineOp)
          if (p >= 1) {
            phase = 'HOLD_BEFORE'
            phaseStart = now
          }
        } else if (phase === 'HOLD_BEFORE') {
          applyWipe(roomIdx, 100, 0)
          if (elapsed >= 900) {
            phase = 'REVEAL'
            phaseStart = now
          }
        }

        autoRafRef.current = requestAnimationFrame(tick)
      }

      applyWipe(roomIdx, 100, 0)
      autoRafRef.current = requestAnimationFrame(tick)
    },
    [applyWipe, stopAutoSweep]
  )

  // Track section visibility so secondary tab auto-sweeps pause completely offscreen
  useEffect(() => {
    const el = runwayRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting
        if (entry.isIntersecting && activeRoomRef.current !== 0 && autoRafRef.current === null) {
          startAutoSweepForRoom(activeRoomRef.current)
        } else if (!entry.isIntersecting) {
          stopAutoSweep()
        }
      },
      { threshold: 0.05 }
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      stopAutoSweep()
    }
  }, [startAutoSweepForRoom, stopAutoSweep])

  // GSAP ScrollTrigger pinned scrub for Living Lounge (Room 0) — Both Desktop & Mobile
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)

    mountRoomLayers(0)
    if (mq.matches || !runwayRef.current) {
      applyWipe(0, 0, 0)
      return
    }

    applyWipe(0, 100, 0)
    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ ignoreMobileResize: true })

    const proxy = { pos: 100, lineOpacity: 0 }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (scrollHintRef.current) {
              scrollHintRef.current.style.opacity = self.progress > 0.12 ? '0' : '1'
            }
          },
        },
        onUpdate: () => {
          scrollPosRef.current = proxy.pos
          scrollLineOpacityRef.current = proxy.lineOpacity
          if (activeRoomRef.current === 0) {
            applyWipe(0, proxy.pos, proxy.lineOpacity)
          }
        },
      })

      // 0.00 -> 0.08: Brief hold on BEFORE while golden beam materializes at right edge
      tl.to(proxy, { lineOpacity: 1, duration: 0.08, ease: 'power1.out' }, 0)

      // 0.08 -> 0.88: Smooth 1:1 scroll-linked Right-to-Left wipe (100% -> 0%)
      tl.to(proxy, { pos: 0, duration: 0.8, ease: 'none' }, 0.08)

      // 0.88 -> 0.96: Softly dissolve golden beam at left edge; hold finished AFTER through 1.00
      tl.to(proxy, { lineOpacity: 0, duration: 0.08, ease: 'power1.in' }, 0.88)
      tl.to(proxy, { pos: 0, duration: 0.04, ease: 'none' }, 0.96)
    }, runwayRef)

    return () => {
      ctx.revert()
    }
  }, [applyWipe, mountRoomLayers])

  // Room Tab / Arrow Selection
  const handleSelectTab = useCallback(
    (roomIdx: number) => {
      activeRoomRef.current = roomIdx
      setActiveRoomIndex(roomIdx)
      mountRoomLayers(roomIdx)

      if (roomIdx === 0) {
        stopAutoSweep()
        applyWipe(0, reducedMotion ? 0 : scrollPosRef.current, reducedMotion ? 0 : scrollLineOpacityRef.current)
      } else if (reducedMotion) {
        stopAutoSweep()
        applyWipe(roomIdx, 0, 0)
      } else {
        startAutoSweepForRoom(roomIdx)
      }
    },
    [applyWipe, mountRoomLayers, reducedMotion, startAutoSweepForRoom, stopAutoSweep]
  )

  const handleNextSlide = () => {
    handleSelectTab((activeRoomIndex + 1) % 3)
  }

  const handlePrevSlide = () => {
    handleSelectTab((activeRoomIndex - 1 + 3) % 3)
  }

  return (
    <section
      ref={runwayRef}
      id="transformations"
      className={`relative z-10 w-full bg-[#FAF8F5] rounded-t-[28px] sm:rounded-t-[44px] border-t border-[#E7E3DC] select-none ${
        reducedMotion ? 'py-16 sm:py-24' : 'h-[215vh] sm:h-[235vh] lg:h-[250vh]'
      }`}
    >
      {/* Lightweight zero-blur top curtain depth strip (replaces heavy 250vh box-shadow during Reviews overlap) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 inset-x-0 h-6"
        style={{
          background: 'linear-gradient(to top, rgba(28,25,23,0.08) 0%, transparent 100%)',
        }}
      />
      {/* Native GPU Sticky Stage (100% compositor-pinned on desktop & mobile, 0 pin-spacer jitter) */}
      <div
        className={`${
          reducedMotion ? 'relative' : 'sticky top-0 h-[100svh]'
        } w-full overflow-hidden flex items-center pt-16 pb-4 sm:pt-20 sm:pb-6 lg:py-10`}
      >
        {/* Background Soft Glow (Zero-GPU-Blur radial gradient for locked 120 FPS) */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[360px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(197,168,128,0.16) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center mb-4 sm:mb-7 lg:mb-8">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#C5A880]/30 bg-[#C5A880]/10 text-[#8C6D3F] text-[10px] sm:text-xs font-semibold tracking-wider uppercase mb-2 sm:mb-3 shadow-xs">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#8C6D3F]" />
              <span>BEFORE &amp; AFTER TRANSFORMATIONS</span>
            </div>

            <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-[#1C1917] tracking-tight">
              See the Space <span className="text-[#8C6D3F] italic">Transformed</span>
            </h2>

            <p className="mt-1.5 sm:mt-2.5 max-w-2xl mx-auto text-xs sm:text-sm md:text-base text-[#78716C] leading-relaxed">
              Witness empty spaces effortlessly turn into luxurious, fully finished living spaces.
            </p>

            {/* Room Selector Switcher Tabs */}
            <div className="mt-3.5 sm:mt-5 flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex items-center p-1 sm:p-1.5 rounded-full bg-white border border-[#E7E3DC] shadow-sm">
                {ROOM_TABS.map((tab, idx) => {
                  const IconComponent = tab.icon
                  const isActive = activeRoomIndex === idx
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectTab(idx)}
                      className={`inline-flex items-center gap-1.5 sm:gap-2 m-0.5 sm:m-1 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-medium transition-[background-color,color,scale,box-shadow] duration-300 ease-out cursor-pointer ${
                        isActive
                          ? 'bg-[#1C1917] text-[#FAF8F5] shadow-sm scale-[1.03]'
                          : 'text-[#78716C] hover:text-[#1C1917] hover:bg-black/5'
                      }`}
                    >
                      <IconComponent className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span>{tab.roomType}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* The Comparison Showcase Frame with Side Arrows */}
          <div className="relative max-w-5xl mx-auto">
            {/* Main Showcase Canvas: Pure GPU compositor wipe (0 clip-path repaints!) */}
            <div
              className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[52svh] sm:max-h-[56svh] lg:max-h-[58svh] rounded-2xl md:rounded-3xl overflow-hidden shadow-xl border border-[#E7E3DC] bg-black select-none pointer-events-auto transform-gpu"
              style={{ contain: 'paint layout' }}
            >
              {/* 6 PERMANENT MOUNTED SLIDE LAYERS: Pure GPU translate3d curtain wipe (only active AFTER promoted) */}
              {SIX_SLIDES.map((slide, idx) => {
                const isInitialRoom = idx < 2
                const isInitialAfter = idx === 1

                return (
                  <div
                    key={slide.id}
                    ref={(el) => {
                      layerWrapRefs.current[idx] = el
                    }}
                    className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none"
                    style={{
                      display: isInitialRoom ? 'block' : 'none',
                      zIndex: idx === 0 ? 1 : idx === 1 ? 2 : 0,
                      willChange: isInitialAfter ? 'transform' : 'auto',
                      transform: isInitialAfter ? 'translate3d(100%, 0, 0)' : 'translate3d(0%, 0, 0)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <div
                      ref={(el) => {
                        layerInnerRefs.current[idx] = el
                      }}
                      className="relative w-full h-full"
                      style={{
                        willChange: isInitialAfter ? 'transform' : 'auto',
                        transform: isInitialAfter ? 'translate3d(-100%, 0, 0)' : 'translate3d(0%, 0, 0)',
                        backfaceVisibility: 'hidden',
                      }}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.label}
                        fill
                        priority={isInitialRoom}
                        loading={isInitialRoom ? 'eager' : 'lazy'}
                        decoding="async"
                        quality={78}
                        draggable={false}
                        sizes="(max-width: 640px) 92vw, (max-width: 1024px) 88vw, 1024px"
                        className="object-cover object-center pointer-events-none select-none"
                      />

                      {/* Minimal Editorial Label (Bottom-Center, wipes pixel-for-pixel across the golden beam) */}
                      <div
                        className="absolute inset-x-0 bottom-0 h-24 sm:h-32 z-10 flex items-end justify-center pb-4 sm:pb-7 pointer-events-none select-none px-4"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(16,14,12,0.48) 0%, rgba(16,14,12,0.16) 52%, transparent 100%)',
                        }}
                      >
                        <div className="inline-flex items-baseline gap-2.5 sm:gap-3.5">
                          <span
                            className={`text-base sm:text-2xl md:text-[28px] font-sans font-bold uppercase tracking-[0.26em] leading-none ${
                              slide.isAfter ? 'text-white' : 'text-white/85'
                            }`}
                            style={{
                              textShadow: '0 2px 14px rgba(0,0,0,0.38)',
                            }}
                          >
                            {slide.isAfter ? 'AFTER' : 'BEFORE'}
                          </span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full self-center ${
                              slide.isAfter
                                ? 'bg-[#DFBA73] shadow-[0_0_8px_rgba(223,186,115,0.85)]'
                                : 'bg-white/55'
                            }`}
                          />
                          <span
                            className={`text-xs sm:text-sm md:text-base font-serif italic tracking-wide leading-none ${
                              slide.isAfter ? 'text-[#F5E6C8]' : 'text-white/75'
                            }`}
                            style={{
                              textShadow: '0 2px 12px rgba(0,0,0,0.42)',
                            }}
                          >
                            {slide.isAfter ? 'Finished Sanctuary' : 'Bare Shell Space'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Luminous Golden Divider Reveal Beam: Previous look & feel on pure GPU translate3d */}
              <div
                ref={dividerWrapRef}
                className="pointer-events-none absolute inset-0 z-20 will-change-[transform,opacity] select-none"
                style={{ transform: 'translate3d(100%, 0, 0)', opacity: 0, backfaceVisibility: 'hidden' }}
                aria-hidden="true"
              >
                <div className="absolute top-0 bottom-0 left-0 w-[2px] -ml-[1px] bg-gradient-to-b from-[#C5A880]/30 via-[#FFF4D0] to-[#C5A880]/30 shadow-[0_0_12px_rgba(212,175,55,0.75)]" />
              </div>

              {/* Room Title Floating Header */}
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-30 pointer-events-none select-none">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-serif font-bold text-white bg-black/75 border border-white/20 shadow-md">
                  <span ref={titleTextRef}>{SIX_SLIDES[0].roomTitle}</span>
                  <span ref={titleTagRef} className="hidden sm:inline text-[10px] font-mono text-[#D8BC95] font-normal">
                    • {SIX_SLIDES[0].roomTag}
                  </span>
                </span>
              </div>

              {/* Carousel Previous Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handlePrevSlide()
                }}
                aria-label="Previous room"
                className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-2.5 rounded-full bg-black/60 text-white hover:text-[#C5A880] border border-white/20 hover:border-[#C5A880]/50 transition-[color,border-color,scale] duration-300 shadow-md hover:scale-110 active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
              </button>

              {/* Carousel Next Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleNextSlide()
                }}
                aria-label="Next room"
                className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-2.5 rounded-full bg-black/60 text-white hover:text-[#C5A880] border border-white/20 hover:border-[#C5A880]/50 transition-[color,border-color,scale] duration-300 shadow-md hover:scale-110 active:scale-95 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
              </button>
            </div>

            {/* Bottom Pagination Dots + Subtle Scroll Cue */}
            <div className="mt-3.5 sm:mt-5 flex flex-col items-center justify-center gap-2">
              <div className="flex items-center justify-center gap-2.5">
                {ROOM_TABS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectTab(idx)}
                    aria-label={`Go to room ${idx + 1}`}
                    className={`transition-[width,background-color] duration-500 ease-out rounded-full cursor-pointer ${
                      activeRoomIndex === idx
                        ? 'w-8 h-2 bg-[#8C6D3F]'
                        : 'w-2 h-2 bg-[#D4AF37]/30 hover:bg-[#D4AF37]/60'
                    }`}
                  />
                ))}
              </div>

              {!reducedMotion && activeRoomIndex === 0 && (
                <span
                  ref={scrollHintRef}
                  className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.24em] text-[#8C6D3F]/75 transition-opacity duration-500"
                >
                  Scroll to reveal transformation ↓
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
