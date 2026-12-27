'use client'

import React, { useEffect, useRef, useState, useMemo } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'

const config = {
  LERP_FACTOR: 0.045, // Silky inertial glide tail
  PARALLAX_FACTOR: -0.28, // Deep editorial parallax inside each frame
  IMAGE_SCALE: 1.9, // Generous headroom so parallax never clips edges
  SCROLL_SLIDE_BUDGET: 3.6, // Sweeps smoothly across ~3-4 slides as you scroll past, then hands off
}

export interface SliderItem {
  title: string
  category?: string
  img: string
  url?: string
}

const GREEN_AND_YOUNG_SLIDES: SliderItem[] = [
  {
    title: 'The Duplex Penthouse',
    category: 'Living & Lounges',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg',
    url: '/gallery',
  },
  {
    title: 'Quartzite Waterfall Kitchen',
    category: 'Modular Kitchens',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg',
    url: '/gallery',
  },
  {
    title: 'Fluted Walnut Sanctuary',
    category: 'Master Suites',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg',
    url: '/gallery',
  },
  {
    title: 'Translucent Onyx Mandir',
    category: 'Sacred Mandirs',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/mandir-sanctuary.jpg',
    url: '/gallery',
  },
  {
    title: 'Fluted Glass Dressing Atelier',
    category: 'Walk-In Wardrobes',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/interiors/walkin-wardrobe.jpg',
    url: '/gallery',
  },
  {
    title: 'Monolith Quartzite Dining',
    category: 'Living & Lounges',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/dining-suite.jpg',
    url: '/gallery',
  },
  {
    title: 'Calacatta Spa Retreat',
    category: 'Spa Bathrooms',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/spa-bathroom.jpg',
    url: '/gallery',
  },
  {
    title: 'Midnight Acoustic Cinema',
    category: 'Living & Lounges',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/media-lounge.jpg',
    url: '/gallery',
  },
  {
    title: 'Concealed Appliance Wall',
    category: 'Modular Kitchens',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen-2.jpg',
    url: '/gallery',
  },
  {
    title: 'Bespoke Acoustic Suite',
    category: 'Master Suites',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite-2.jpg',
    url: '/gallery',
  },
  {
    title: 'Boutique Wardrobe Suite',
    category: 'Walk-In Wardrobes',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/walkin-wardrobe-2.jpg',
    url: '/gallery',
  },
  {
    title: 'Brass Jaali Puja Sanctuary',
    category: 'Sacred Mandirs',
    img: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/mandir-sanctuary-2.jpg',
    url: '/gallery',
  },
]

interface LinkSliderProps {
  items?: SliderItem[]
}

export function LinkSlider({ items }: LinkSliderProps) {
  const router = useRouter()
  const sliderRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const imageRefs = useRef<Array<HTMLImageElement | null>>([])
  const rafRef = useRef<number | null>(null)
  const isSectionVisible = useRef(false)

  const [isClient, setIsClient] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  const stateRef = useRef({
    currentX: 0,
    targetX: 0,
    scrollOffset: 0,
    dragOffset: 0,
    minX: 0,
    viewportW: 1440,
    viewportH: 900,
    slideWidth: 390,
    gap: 36,
    isDragging: false,
    startX: 0,
    lastMouseX: 0,
    startDragOffset: 0,
    dragDistance: 0,
    hasActuallyDragged: false,
  })

  const renderedSlides = useMemo(() => {
    const source = items && items.length > 0 ? items : GREEN_AND_YOUNG_SLIDES
    return source.map((item, i) => ({
      ...item,
      key: `gy-slide-${i}-${item.title}`,
    }))
  }, [items])

  useEffect(() => {
    setIsClient(true)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)

    let resizeTimeout: ReturnType<typeof setTimeout> | null = null
    const onResize = () => setIsMobile(window.innerWidth <= 1000)
    const debouncedResize = () => {
      if (resizeTimeout) clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(onResize, 150)
    }
    onResize()
    window.addEventListener('resize', debouncedResize)
    return () => {
      window.removeEventListener('resize', debouncedResize)
      if (resizeTimeout) clearTimeout(resizeTimeout)
    }
  }, [])

  const slideWidth = isMobile ? 210 : 390
  const slideGap = isMobile ? 20 : 36

  useEffect(() => {
    if (!isClient || !sliderRef.current) return
    const sliderEl = sliderRef.current
    const s = stateRef.current
    s.slideWidth = slideWidth
    s.gap = slideGap

    const slideStep = s.slideWidth + s.gap
    const sidePadding = isMobile ? 24 : 72
    const totalTrackWidth =
      renderedSlides.length * slideStep - s.gap + sidePadding * 2

    const recalcBounds = () => {
      s.viewportW = window.innerWidth
      s.viewportH = window.innerHeight
      s.minX = Math.min(0, s.viewportW - totalTrackWidth)
    }
    recalcBounds()

    const clampX = (x: number) => Math.max(s.minX, Math.min(0, x))

    // Normalized scroll progress across the viewport pass (0 -> 1)
    const computeScrollOffset = () => {
      const rect = sliderEl.getBoundingClientRect()
      const totalSpan = s.viewportH + rect.height
      const rawProgress = (s.viewportH - rect.top) / totalSpan
      const clampedProgress = Math.max(0, Math.min(1, rawProgress))
      const maxScrollTravel = Math.min(
        Math.abs(s.minX),
        slideStep * config.SCROLL_SLIDE_BUDGET
      )
      return -clampedProgress * maxScrollTravel
    }

    const syncTarget = () => {
      s.targetX = clampX(s.scrollOffset + s.dragOffset)
    }

    // Frame first slides immediately on mount
    s.scrollOffset = computeScrollOffset()
    syncTarget()
    s.currentX = s.targetX

    const applyTransforms = () => {
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${s.currentX}px, 0, 0)`
      }

      if (prefersReducedMotion) return

      const viewportCenter = s.viewportW / 2
      const cullRange = s.viewportW * 1.2
      for (let i = 0; i < renderedSlides.length; i++) {
        const img = imageRefs.current[i]
        if (!img) continue
        const slideCenter =
          s.currentX + sidePadding + i * slideStep + s.slideWidth / 2
        const distance = slideCenter - viewportCenter
        if (Math.abs(distance) > cullRange) continue
        const offset = distance * config.PARALLAX_FACTOR
        img.style.transform = `translate3d(${offset}px, 0, 0) scale(${config.IMAGE_SCALE})`
      }
    }

    applyTransforms()

    const stopLoop = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }

    const animate = () => {
      if (!isSectionVisible.current && !s.isDragging) {
        rafRef.current = null
        return
      }

      const diff = s.targetX - s.currentX
      s.currentX += diff * (prefersReducedMotion ? 0.25 : config.LERP_FACTOR)
      applyTransforms()

      // Let the silky glide tail finish cleanly before pausing RAF
      if (!s.isDragging && Math.abs(diff) < 0.05) {
        s.currentX = s.targetX
        applyTransforms()
        rafRef.current = null
        return
      }

      rafRef.current = requestAnimationFrame(animate)
    }

    const startLoop = () => {
      if (
        rafRef.current === null &&
        (isSectionVisible.current || s.isDragging)
      ) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }

    const sectionObserver = new IntersectionObserver(
      ([entry]) => {
        isSectionVisible.current = entry.isIntersecting
        if (entry.isIntersecting) {
          s.scrollOffset = computeScrollOffset()
          syncTarget()
          startLoop()
        } else {
          stopLoop()
        }
      },
      { rootMargin: '200px 0px', threshold: 0.01 }
    )
    sectionObserver.observe(sliderEl)

    const handleWindowScroll = () => {
      if (!isSectionVisible.current) return
      s.scrollOffset = computeScrollOffset()
      syncTarget()
      startLoop()
    }

    const handleWindowResize = () => {
      recalcBounds()
      s.scrollOffset = computeScrollOffset()
      syncTarget()
      applyTransforms()
    }

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      s.dragOffset =
        clampX(s.scrollOffset + s.dragOffset - e.deltaX * 1.5) - s.scrollOffset
      syncTarget()
      startLoop()
    }

    let dragResetTimeout: ReturnType<typeof setTimeout> | null = null

    const handleTouchStart = (e: TouchEvent) => {
      s.isDragging = true
      s.startX = e.touches[0].clientX
      s.startDragOffset = s.dragOffset
      s.dragDistance = 0
      s.hasActuallyDragged = false
      startLoop()
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!s.isDragging) return
      const dx = (e.touches[0].clientX - s.startX) * 2.2
      s.dragOffset =
        clampX(s.scrollOffset + s.startDragOffset + dx) - s.scrollOffset
      s.dragDistance = Math.abs(dx)
      if (s.dragDistance > 5) s.hasActuallyDragged = true
      syncTarget()
      startLoop()
    }

    const handleTouchEnd = () => {
      s.isDragging = false
      if (dragResetTimeout) clearTimeout(dragResetTimeout)
      dragResetTimeout = setTimeout(() => (s.hasActuallyDragged = false), 100)
    }

    const handleMouseDown = (e: MouseEvent) => {
      e.preventDefault()
      s.isDragging = true
      s.startX = e.clientX
      s.lastMouseX = e.clientX
      s.dragDistance = 0
      s.hasActuallyDragged = false
      startLoop()
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!s.isDragging) return
      const dx = (e.clientX - s.lastMouseX) * 1.8
      s.lastMouseX = e.clientX
      s.dragOffset =
        clampX(s.scrollOffset + s.dragOffset + dx) - s.scrollOffset
      s.dragDistance += Math.abs(dx)
      if (s.dragDistance > 3) s.hasActuallyDragged = true
      syncTarget()
      startLoop()
    }

    const handleMouseUp = () => {
      if (!s.isDragging) return
      s.isDragging = false
      if (dragResetTimeout) clearTimeout(dragResetTimeout)
      dragResetTimeout = setTimeout(() => (s.hasActuallyDragged = false), 100)
    }

    const handleDragStart = (ev: DragEvent) => ev.preventDefault()

    window.addEventListener('scroll', handleWindowScroll, { passive: true })
    window.addEventListener('resize', handleWindowResize, { passive: true })
    sliderEl.addEventListener('wheel', handleWheel, { passive: true })
    sliderEl.addEventListener('touchstart', handleTouchStart, { passive: true })
    sliderEl.addEventListener('touchmove', handleTouchMove, { passive: true })
    sliderEl.addEventListener('touchend', handleTouchEnd, { passive: true })
    sliderEl.addEventListener('mousedown', handleMouseDown)
    sliderEl.addEventListener('mouseleave', handleMouseUp)
    sliderEl.addEventListener('dragstart', handleDragStart)

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      stopLoop()
      sectionObserver.disconnect()
      if (dragResetTimeout) clearTimeout(dragResetTimeout)

      window.removeEventListener('scroll', handleWindowScroll)
      window.removeEventListener('resize', handleWindowResize)
      sliderEl.removeEventListener('wheel', handleWheel)
      sliderEl.removeEventListener('touchstart', handleTouchStart)
      sliderEl.removeEventListener('touchmove', handleTouchMove)
      sliderEl.removeEventListener('touchend', handleTouchEnd)
      sliderEl.removeEventListener('mousedown', handleMouseDown)
      sliderEl.removeEventListener('mouseleave', handleMouseUp)
      sliderEl.removeEventListener('dragstart', handleDragStart)

      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isClient, isMobile, slideWidth, slideGap, renderedSlides.length, prefersReducedMotion])

  const onSlideClick = (url?: string) => (e: React.MouseEvent) => {
    const s = stateRef.current
    if (s.dragDistance < 10 && !s.hasActuallyDragged) {
      if (url) router.push(url)
    } else {
      e.preventDefault()
    }
  }

  return (
    <div className="w-full pt-10 sm:pt-14 md:pt-20 bg-[#FAF8F5]">
      <section
        ref={sliderRef}
        aria-label="Green & Young Architectural Interior Showcase"
        className="relative overflow-hidden w-full h-[60dvh] min-h-[450px] lg:h-[90vh] lg:max-h-[900px] bg-[#0B0D0C] border-y border-white/[0.06] select-none cursor-grab active:cursor-grabbing flex flex-col justify-center"
        style={{ touchAction: 'pan-y' }}
      >
        {/* Subtle Top Editorial Eyebrow Bar */}
        <div className="pointer-events-none absolute top-5 lg:top-8 inset-x-0 z-20 flex items-center justify-between px-6 lg:px-[72px]">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C5A880]" />
            <span className="text-[10px] lg:text-[11px] font-mono uppercase tracking-[0.26em] text-[#C5A880]/90">
              Green &amp; Young · Architectural Archive
            </span>
          </div>
          <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-[0.22em] text-white/40">
            Scroll or Drag
          </span>
        </div>

        {/* Soft Left & Right Edge Vignettes */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#0B0D0C] to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#0B0D0C] to-transparent z-10"
          aria-hidden="true"
        />

        {/* Horizontal Parallax Track */}
        <div
          ref={trackRef}
          className="flex items-center px-6 lg:px-[72px] py-10 lg:py-12"
          style={{ gap: `${slideGap}px`, willChange: 'transform' }}
        >
          {renderedSlides.map((slide, i) => (
            <div
              key={slide.key}
              className="group relative shrink-0 overflow-hidden bg-neutral-950 border border-white/[0.08] hover:border-[#C5A880]/40 transition-colors duration-500"
              onClick={onSlideClick(slide.url)}
              style={{
                width: `${slideWidth}px`,
                height: isMobile ? '300px' : '640px',
              }}
            >
              <div className="relative w-full h-full overflow-hidden">
                <Image
                  ref={(img) => {
                    imageRefs.current[i] = img
                  }}
                  src={slide.img}
                  alt={`${slide.title} — Green & Young Interiors`}
                  fill
                  sizes="(max-width: 1000px) 210px, 390px"
                  quality={80}
                  loading={i < 4 ? 'eager' : 'lazy'}
                  decoding="async"
                  style={{
                    objectFit: 'cover',
                    transform: prefersReducedMotion
                      ? 'scale(1.02)'
                      : `translate3d(0px, 0, 0) scale(${config.IMAGE_SCALE})`,
                    willChange: 'transform',
                  }}
                  draggable={false}
                />
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4 lg:p-5 flex justify-between items-end bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                <div className="min-w-0 pr-3">
                  {slide.category && (
                    <p className="text-[9px] lg:text-[10px] font-mono uppercase tracking-[0.2em] text-[#C5A880] mb-1 truncate">
                      {slide.category}
                    </p>
                  )}
                  <p className="text-xs lg:text-sm font-medium tracking-wide text-white truncate">
                    {slide.title}
                  </p>
                </div>
                <div className="w-4 h-4 shrink-0 text-[#C5A880] mb-0.5 transition-transform duration-300 group-hover:translate-x-0.5">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Subtle Closing Bar */}
        <div className="absolute bottom-5 lg:bottom-7 inset-x-0 z-20 flex items-center justify-between px-6 lg:px-[72px] pointer-events-none">
          <span className="text-[10px] lg:text-[11px] font-mono uppercase tracking-[0.22em] text-white/40">
            {renderedSlides.length} Signature Interiors
          </span>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => router.push('/gallery')}
            className="pointer-events-auto inline-flex items-center gap-1.5 text-[10px] lg:text-[11px] font-mono uppercase tracking-[0.22em] text-[#C5A880]/90 hover:text-[#DFBA73] transition-colors cursor-pointer"
          >
            <span>Explore Full Gallery</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </div>
  )
}

export default LinkSlider
