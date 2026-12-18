'use client'

import React, { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Star, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'
import { openEstimateSheet } from './bottom-sheet-form'

interface ReviewStory {
  id: string
  name: string
  initials: string
  property: string
  tag: string
  text: string
  images: [
    { src: string; alt: string },
    { src: string; alt: string },
    { src: string; alt: string },
  ]
}

const REVIEW_STORIES: ReviewStory[] = [
  {
    id: 'malhotra',
    name: 'Vikram & Neha Malhotra',
    initials: 'VM',
    property: 'Godrej Woods, Sector 43, Noida · 4 BHK',
    tag: 'Complete Handover',
    text: 'From the Italian marble polishing to the custom fluted acoustic living room, Green & Young delivered pure perfection in 45 days. The 3D VR walkthrough matched the physical handover 1:1.',
    images: [
      { src: '/images/interiors/penthouse-living.jpg', alt: 'Fluted acoustic living room at Godrej Woods' },
      { src: '/images/interiors/dining-suite.jpg', alt: 'Monolith quartzite dining suite' },
      { src: '/images/interiors/master-suite.jpg', alt: 'Bespoke master bedroom sanctuary' },
    ],
  },
  {
    id: 'bakshi',
    name: 'Col. Rajeshwar & Sunita Bakshi',
    initials: 'RB',
    property: 'ATS Knightsbridge, Sector 124, Noida · Penthouse',
    tag: 'Super Luxury Handover',
    text: 'Flawless modular kitchen with Blum hardware, quartz island, and bespoke veneer millwork. Zero hidden charges and the site engineers maintained pristine cleanliness throughout.',
    images: [
      { src: '/images/interiors/modular-kitchen.jpg', alt: 'German precision quartz island kitchen' },
      { src: '/images/interiors/modular-kitchen-2.jpg', alt: 'Concealed appliance wall cabinetry' },
      { src: '/images/interiors/dining-suite.jpg', alt: 'Formal dining area handover' },
    ],
  },
  {
    id: 'roy',
    name: 'Dr. Ananya & Kunal Roy',
    initials: 'AR',
    property: 'Jaypee Greens, Greater Noida · Golf Villa',
    tag: 'Villa Architecture',
    text: 'Our double-height feature wall and custom onyx-backlit Mandir are absolute showstoppers. Their complete interior team handled civil and MEP hurdles effortlessly.',
    images: [
      { src: '/images/interiors/mandir-sanctuary.jpg', alt: 'Backlit translucent onyx Mandir sanctuary' },
      { src: '/images/interiors/mandir-sanctuary-2.jpg', alt: 'Brass jaali puja room detail' },
      { src: '/images/interiors/penthouse-living.jpg', alt: 'Double-height villa living lounge' },
    ],
  },
  {
    id: 'singhania',
    name: 'Siddharth & Priya Singhania',
    initials: 'SS',
    property: 'DLF The Camellias, Gurgaon · Bespoke Suite',
    tag: 'Bespoke Millwork',
    text: 'Exceptional craftsmanship in walk-in wardrobes, concealed sensor lighting, and acoustic ceilings. Truly a five-star hotel sanctuary inside our private residence.',
    images: [
      { src: '/images/interiors/walkin-wardrobe.jpg', alt: 'Fluted glass walk-in wardrobe atelier' },
      { src: '/images/interiors/walkin-wardrobe-2.jpg', alt: 'Custom sensor-lit dressing suite' },
      { src: '/images/interiors/spa-bathroom.jpg', alt: 'Calacatta marble spa bathroom' },
    ],
  },
  {
    id: 'rao',
    name: 'Harshvardhan & Divya Rao',
    initials: 'HR',
    property: 'Ace Starlit, Sector 152, Noida · 4 BHK',
    tag: 'On-Time Handover',
    text: 'The master suite with its floating vanity and ambient warm cove lighting exceeded every expectation. Green & Young turned our bare apartment shell into an architectural masterpiece.',
    images: [
      { src: '/images/interiors/master-suite-2.jpg', alt: 'Ambient cove-lit master suite' },
      { src: '/images/interiors/spa-bathroom.jpg', alt: 'Luxury spa bath sanctuary' },
      { src: '/images/interiors/walkin-wardrobe.jpg', alt: 'Walk-in wardrobe craftsmanship' },
    ],
  },
  {
    id: 'chawla',
    name: 'Abhishek & Pooja Chawla',
    initials: 'AC',
    property: 'Gulshan Dynasty, Sector 144, Noida · Luxury Residence',
    tag: 'Executive Luxury',
    text: 'Unmatched quality of PU finish cabinetry, German architectural hardware, and daily WhatsApp site progress logs. Highly recommended for discerning homeowners.',
    images: [
      { src: '/images/interiors/media-lounge.jpg', alt: 'Acoustic midnight private cinema lounge' },
      { src: '/images/interiors/penthouse-living.jpg', alt: 'Luxury residence living area' },
      { src: '/images/interiors/modular-kitchen.jpg', alt: 'PU finish modular kitchen' },
    ],
  },
]

export function Reviews() {
  const runwayRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const collageRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const scrollHintRef = useRef<HTMLSpanElement>(null)
  const counterTextRef = useRef<HTMLSpanElement>(null)
  const archiveLabelRef = useRef<HTMLSpanElement>(null)
  const prevBtnRef = useRef<HTMLButtonElement>(null)
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const stRef = useRef<ScrollTrigger | null>(null)
  const activeIdxRef = useRef(0)
  const hintHiddenRef = useRef(false)

  // Used only as fallback when prefers-reduced-motion is enabled (0 React re-renders during normal scroll!)
  const [reducedIdx, setReducedIdx] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  // Timeline proportions: stories occupy [0 -> STORY_END_RATIO], followed by brief rest & overlap recede
  const STORY_SPAN = REVIEW_STORIES.length - 1
  const REST_SPAN = 0.35
  const RECEDE_SPAN = 1.35
  const TOTAL_TIMELINE = STORY_SPAN + REST_SPAN + RECEDE_SPAN
  const STORY_END_RATIO = STORY_SPAN / TOTAL_TIMELINE

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    if (mq.matches || !runwayRef.current) return

    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ ignoreMobileResize: true })

    const ctx = gsap.context(() => {
      const total = REVIEW_STORIES.length
      const textEls = gsap.utils.toArray<HTMLElement>('.review-text-layer')
      const photo1Wraps = gsap.utils.toArray<HTMLElement>('.review-p1-wrap')
      const photo2Wraps = gsap.utils.toArray<HTMLElement>('.review-p2-wrap')
      const photo3Wraps = gsap.utils.toArray<HTMLElement>('.review-p3-wrap')
      const photo1Imgs = gsap.utils.toArray<HTMLElement>('.review-p1-img')
      const photo2Imgs = gsap.utils.toArray<HTMLElement>('.review-p2-img')
      const photo3Imgs = gsap.utils.toArray<HTMLElement>('.review-p3-img')

      // Initial state: Story 0 visible, Stories 1..N tucked behind left-edge curtain
      textEls.forEach((el, i) => {
        gsap.set(el, {
          autoAlpha: i === 0 ? 1 : 0,
          y: i === 0 ? 0 : 22,
          force3D: true,
        })
      })

      for (let i = 0; i < total; i++) {
        const isFirst = i === 0
        gsap.set([photo1Wraps[i], photo2Wraps[i], photo3Wraps[i]], {
          xPercent: isFirst ? 0 : -102,
          visibility: isFirst ? 'visible' : 'hidden',
          zIndex: i + 1,
          force3D: true,
        })
        gsap.set([photo1Imgs[i], photo2Imgs[i], photo3Imgs[i]], {
          xPercent: isFirst ? 0 : 28,
          scale: isFirst ? 1 : 1.08,
          force3D: true,
        })
      }

      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, {
          scaleX: 1 / total,
          transformOrigin: 'left center',
          force3D: true,
        })
      }

      // Native CSS `position: sticky` handles pinning on the GPU compositor thread (100% mobile-safe),
      // while GSAP ScrollTrigger scrubs pure GPU translate3d transforms with 0 React re-renders!
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut', force3D: true },
        scrollTrigger: {
          trigger: runwayRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.35,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const storyProgress = Math.min(1, self.progress / STORY_END_RATIO)
            const idx = Math.min(total - 1, Math.round(storyProgress * (total - 1)))
            if (idx !== activeIdxRef.current) {
              activeIdxRef.current = idx
              const num = String(idx + 1).padStart(2, '0')
              if (counterTextRef.current) {
                counterTextRef.current.textContent = `${num} / ${String(total).padStart(2, '0')}`
              }
              if (archiveLabelRef.current) {
                archiveLabelRef.current.textContent = `Handover Archive · ${num}`
              }
              if (prevBtnRef.current) {
                prevBtnRef.current.disabled = idx === 0
              }
              if (nextBtnRef.current) {
                nextBtnRef.current.disabled = idx === total - 1
              }
            }
            const shouldHideHint = self.progress > 0.04
            if (shouldHideHint !== hintHiddenRef.current) {
              hintHiddenRef.current = shouldHideHint
              if (scrollHintRef.current) {
                scrollHintRef.current.style.opacity = shouldHideHint ? '0' : '1'
              }
            }
          },
        },
      })

      stRef.current = tl.scrollTrigger ?? null

      // Continuous scrubbed progress rail across the 6 stories
      if (progressBarRef.current) {
        tl.to(
          progressBarRef.current,
          { scaleX: 1, ease: 'none', duration: STORY_SPAN },
          0
        )
      }

      // Choreograph each chapter transition (i -> i + 1) using pure GPU translate3d (zero clip-path repaints!)
      for (let i = 0; i < total - 1; i++) {
        const t = i

        // Outgoing text glides gently upward & fades
        tl.to(
          textEls[i],
          { autoAlpha: 0, y: -18, duration: 0.36, ease: 'power2.in' },
          t + 0.08
        )
        // Incoming text rises cleanly into place
        tl.fromTo(
          textEls[i + 1],
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power2.out' },
          t + 0.36
        )

        // Subtle rightward parallax drift on outgoing collage images
        tl.to(
          [photo1Imgs[i], photo2Imgs[i], photo3Imgs[i]],
          { xPercent: 12, duration: 0.65, ease: 'power1.out' },
          t + 0.08
        )

        // Left-to-Right Staggered Curtain Reveal via pure GPU translate3d (unhide on entry, cull buried layer on cover)
        tl.set(photo1Wraps[i + 1], { visibility: 'visible' }, t + 0.11)
        tl.to(
          photo1Wraps[i + 1],
          { xPercent: 0, duration: 0.58, ease: 'power3.inOut' },
          t + 0.12
        )
        tl.to(
          photo1Imgs[i + 1],
          { xPercent: 0, scale: 1, duration: 0.66, ease: 'power2.out' },
          t + 0.12
        )
        tl.set(photo1Wraps[i], { visibility: 'hidden' }, t + 0.71)

        tl.set(photo2Wraps[i + 1], { visibility: 'visible' }, t + 0.2)
        tl.to(
          photo2Wraps[i + 1],
          { xPercent: 0, duration: 0.56, ease: 'power3.inOut' },
          t + 0.21
        )
        tl.to(
          photo2Imgs[i + 1],
          { xPercent: 0, scale: 1, duration: 0.64, ease: 'power2.out' },
          t + 0.21
        )
        tl.set(photo2Wraps[i], { visibility: 'hidden' }, t + 0.78)

        tl.set(photo3Wraps[i + 1], { visibility: 'visible' }, t + 0.29)
        tl.to(
          photo3Wraps[i + 1],
          { xPercent: 0, duration: 0.56, ease: 'power3.inOut' },
          t + 0.3
        )
        tl.to(
          photo3Imgs[i + 1],
          { xPercent: 0, scale: 1, duration: 0.64, ease: 'power2.out' },
          t + 0.3
        )
        tl.set(photo3Wraps[i], { visibility: 'hidden' }, t + 0.87)
      }

      // Final overlap phase: Reviews stays pinned while gently receding in depth
      // as BeforeAfter rises smoothly from the bottom over it
      if (stageRef.current) {
        tl.to(
          stageRef.current,
          {
            scale: 0.94,
            y: -20,
            opacity: 0.48,
            ease: 'power1.inOut',
            duration: RECEDE_SPAN,
          },
          STORY_SPAN + REST_SPAN
        )
      }
    }, runwayRef)

    return () => {
      stRef.current = null
      ctx.revert()
    }
  }, [STORY_END_RATIO, STORY_SPAN, REST_SPAN, RECEDE_SPAN])

  // Interactive Prev / Next synced directly to the sticky runway scroll position
  const jumpToStory = (delta: number) => {
    const current = reducedMotion ? reducedIdx : activeIdxRef.current
    const clamped = Math.max(0, Math.min(REVIEW_STORIES.length - 1, current + delta))
    if (reducedMotion || !stRef.current) {
      activeIdxRef.current = clamped
      setReducedIdx(clamped)
      return
    }
    const st = stRef.current
    const progress = (clamped / (REVIEW_STORIES.length - 1)) * STORY_END_RATIO
    const targetScrollY = st.start + progress * (st.end - st.start)
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' })
  }

  const toggleCollageExpand = () => {
    if (!collageRef.current) return
    const next = collageRef.current.dataset.expanded === 'true' ? 'false' : 'true'
    collageRef.current.dataset.expanded = next
  }

  return (
    <section
      ref={runwayRef}
      id="reviews"
      aria-label="Client Experiences and Verified Homeowner Reviews"
      className={`relative z-0 w-full bg-[#FAF8F5] select-none ${
        reducedMotion
          ? 'py-20'
          : 'h-[430vh] sm:h-[470vh] lg:h-[500vh] -mb-[100svh]'
      }`}
    >
      {/* NATIVE STICKY VIEWPORT: Stays pinned while BeforeAfter rises over it from the bottom */}
      <div
        className={`${reducedMotion ? 'relative' : 'sticky top-0 h-[100svh]'
          } w-full overflow-hidden flex items-center py-6 sm:py-10 lg:py-16`}
      >
        <div
          ref={stageRef}
          className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 will-change-transform"
        >
          {/* Responsive 12-Column Editorial Split: Review Text Left · Scattered 3-Photo Collage Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-9 lg:gap-14 items-center">
            {/* LEFT COLUMN: Uncluttered Editorial Review */}
            <div className="lg:col-span-6 flex flex-col justify-between order-2 lg:order-1">
              {/* Quiet Eyebrow + Trust Rating */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-4 sm:mb-7 lg:mb-9">
                <span className="h-px w-5 sm:w-6 bg-[#C5A880]" aria-hidden="true" />
                <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.26em] text-[#8C6D3F] font-semibold">
                  Client Stories
                </span>
                <span className="text-[#C5A880]/60" aria-hidden="true">·</span>
                <div className="inline-flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={11} className="fill-[#C5A880] text-[#C5A880]" />
                  ))}
                  <span className="ml-1 text-[10px] sm:text-[11px] font-mono text-[#78716C]">
                    4.7 · 500+ Homes
                  </span>
                </div>
              </div>

              {/* Stacked Scroll-Scrubbed Review Layers */}
              <div className="relative min-h-[175px] sm:min-h-[215px] lg:min-h-[255px]">
                {REVIEW_STORIES.map((story, idx) => (
                  <div
                    key={story.id}
                    className={`review-text-layer absolute inset-0 flex flex-col justify-between ${reducedMotion ? (idx === reducedIdx ? 'opacity-100' : 'opacity-0 pointer-events-none') : ''
                      }`}
                  >
                    <blockquote className="text-base sm:text-xl md:text-2xl lg:text-[27px] font-serif italic font-normal text-[#1C1917] leading-[1.42] sm:leading-[1.45] tracking-[-0.01em]">
                      &ldquo;{story.text}&rdquo;
                    </blockquote>

                    {/* Homeowner Attribution */}
                    <div className="mt-4 sm:mt-6 lg:mt-7 flex items-center gap-3">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1C1917] text-[#DFBA73] font-serif font-bold text-xs flex items-center justify-center shrink-0">
                        {story.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="font-serif font-bold text-sm sm:text-base text-[#1C1917]">
                            {story.name}
                          </p>
                          <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C6D3F]">
                            — {story.tag}
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-[#78716C] mt-0.5 truncate">
                          {story.property}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Minimal Navigation + Scrubbed Progress Rail + Quiet CTA */}
              <div className="mt-5 sm:mt-8 lg:mt-10 pt-4 sm:pt-6 border-t border-[#E7E3DC] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      ref={prevBtnRef}
                      type="button"
                      onClick={() => jumpToStory(-1)}
                      disabled={reducedMotion ? reducedIdx === 0 : true}
                      aria-label="Previous client review"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#D8D0C5] bg-transparent hover:bg-[#1C1917] hover:text-[#FAF8F5] hover:border-[#1C1917] disabled:opacity-30 disabled:pointer-events-none text-[#1C1917] flex items-center justify-center transition-colors duration-300 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      ref={nextBtnRef}
                      type="button"
                      onClick={() => jumpToStory(1)}
                      disabled={reducedMotion ? reducedIdx === REVIEW_STORIES.length - 1 : false}
                      aria-label="Next client review"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#D8D0C5] bg-transparent hover:bg-[#1C1917] hover:text-[#FAF8F5] hover:border-[#1C1917] disabled:opacity-30 disabled:pointer-events-none text-[#1C1917] flex items-center justify-center transition-colors duration-300 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <span
                    ref={counterTextRef}
                    className="text-[10px] sm:text-[11px] font-mono tracking-widest text-[#78716C] tabular-nums ml-0.5"
                  >
                    {String((reducedMotion ? reducedIdx : 0) + 1).padStart(2, '0')} / {String(REVIEW_STORIES.length).padStart(2, '0')}
                  </span>

                  {/* Scrubbed Brass Progress Rail */}
                  <div className="w-16 sm:w-24 h-[1.5px] bg-[#E0D8CD] relative overflow-hidden">
                    <div
                      ref={progressBarRef}
                      className="absolute inset-0 bg-[#8C6D3F] will-change-transform"
                      style={
                        reducedMotion
                          ? { transform: `scaleX(${(reducedIdx + 1) / REVIEW_STORIES.length})`, transformOrigin: 'left center' }
                          : undefined
                      }
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openEstimateSheet()}
                  className="group inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-[0.16em] sm:tracking-[0.18em] text-[#1C1917] hover:text-[#8C6D3F] transition-colors duration-300 cursor-pointer"
                >
                  <span>Plan Your Dream Home</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8C6D3F] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </div>

              {/* Whisper-Quiet Scroll Cue */}
              {!reducedMotion && (
                <span
                  ref={scrollHintRef}
                  className="mt-3 sm:mt-4 text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.24em] text-[#8C6D3F]/65 transition-opacity duration-500"
                >
                  Scroll to glide through residences ↓
                </span>
              )}
            </div>

            {/* RIGHT COLUMN: Layered 3-Plane Architectural Editorial Collage with Fluted Stone Plinth */}
            <div className="lg:col-span-6 order-1 lg:order-2">
              <div
                ref={collageRef}
                data-expanded="false"
                onClick={toggleCollageExpand}
                onMouseLeave={() => {
                  if (collageRef.current) collageRef.current.dataset.expanded = 'false'
                }}
                className="group/collage relative w-full h-[260px] sm:h-[360px] lg:h-[520px] max-w-[580px] mx-auto cursor-pointer touch-manipulation"
              >
                {/* Layer 0: Compact Sculpted Fluted-Alabaster Architectural Plinth (Lighter, deeper, inlaid brass frame) */}
                <div
                  className="pointer-events-none absolute left-[17%] right-[13%] top-[16%] bottom-[16%] rounded-[24px] bg-gradient-to-br from-[#FFFFFF] via-[#F9F6F0] to-[#F1EAE1] border border-white shadow-[inset_0_1px_0_rgba(255,255,255,1),0_20px_45px_-14px_rgba(140,109,63,0.18),0_6px_16px_-6px_rgba(28,25,23,0.07)] overflow-hidden z-0"
                  aria-hidden="true"
                >
                  {/* Signature Fine Fluted Architectural Panelling Texture */}
                  <div
                    className="absolute inset-0 opacity-65"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, rgba(197,168,128,0.11) 0px, rgba(197,168,128,0.11) 1px, transparent 1px, transparent 14px)',
                    }}
                  />
                  {/* Soft Sunlit Diagonal Sheen Across Plinth */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.75) 0%, transparent 48%, rgba(223,186,115,0.14) 100%)',
                    }}
                  />
                  {/* Inlaid Champagne-Brass Inner Hairline Frame */}
                  <div className="absolute inset-3 rounded-[16px] border border-[#C5A880]/28" />
                </div>

                {/* Architectural Studio Dot-Matrix Clusters (Pure CSS radial-gradient — 3 nodes instead of 72 SVG circles) */}
                {/* 1. Lower-Left Cluster peeking beneath Photo 1 */}
                <div
                  className="pointer-events-none absolute -left-3.5 bottom-0 w-[78px] h-[65px] z-0"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, rgba(197,168,128,0.48) 1.3px, transparent 1.3px)',
                    backgroundSize: '13px 13px',
                  }}
                  aria-hidden="true"
                />

                {/* 2. Upper-Right Cluster peeking behind Photo 2 */}
                <div
                  className="pointer-events-none absolute -right-3 -top-3.5 w-[65px] h-[78px] z-0"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, rgba(197,168,128,0.45) 1.3px, transparent 1.3px)',
                    backgroundSize: '13px 13px',
                  }}
                  aria-hidden="true"
                />

                {/* 3. Subtle Mid-Top Pocket Cluster between Photo 1 & Photo 2 */}
                <div
                  className="pointer-events-none hidden sm:block absolute left-[45%] top-[1%] w-[52px] h-[39px] z-0"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, rgba(197,168,128,0.36) 1.2px, transparent 1.2px)',
                    backgroundSize: '13px 13px',
                  }}
                  aria-hidden="true"
                />

                {/* Minimal Frameless Plate Stamp Anchored Directly Above Photo 1 */}
                <div className="pointer-events-none hidden sm:inline-flex items-center gap-2 absolute left-0 top-[4.5%] z-20">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8C6D3F]/80" />
                  <span
                    ref={archiveLabelRef}
                    className="text-[9.5px] font-mono uppercase tracking-[0.26em] text-[#8C6D3F] font-semibold"
                  >
                    Handover Archive · 0{(reducedMotion ? reducedIdx : 0) + 1}
                  </span>
                </div>

                {/* LAYER 1 (Back-Right Plane): Photo 2 — Smoothly glides outward up-right (Pure CSS, 0 re-renders) */}
                <div
                  className="absolute right-[3%] top-[2%] w-[44%] h-[44%] rounded-2xl overflow-hidden bg-[#EAE3DA] border border-white/80 shadow-[0_12px_26px_-6px_rgba(28,25,23,0.12)] transform-gpu z-10 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/collage:translate-x-3 group-hover/collage:-translate-y-3 group-data-[expanded=true]/collage:translate-x-3 group-data-[expanded=true]/collage:-translate-y-3"
                  style={{ contain: 'layout paint' }}
                >
                  {REVIEW_STORIES.map((story, idx) => (
                    <div
                      key={`${story.id}-p2`}
                      className={`review-p2-wrap absolute inset-0 overflow-hidden ${reducedMotion ? (idx === reducedIdx ? 'opacity-100 z-10' : 'opacity-0 z-0') : ''
                        }`}
                    >
                      <div className="review-p2-img relative w-full h-full">
                        <Image
                          src={story.images[1].src}
                          alt={story.images[1].alt}
                          fill
                          sizes="(max-width: 768px) 200px, 250px"
                          quality={75}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          className="object-cover object-center"
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pointer-events-none absolute inset-0 z-30 bg-gradient-to-tr from-black/15 via-transparent to-white/10" />
                </div>

                {/* LAYER 2 (Midground Focal Anchor): Photo 1 — Smoothly glides outward left (Pure CSS, 0 re-renders) */}
                <div
                  className="absolute left-0 top-[12%] w-[58%] h-[78%] rounded-2xl overflow-hidden bg-[#EAE3DA] border border-white/85 shadow-[0_20px_44px_-12px_rgba(28,25,23,0.2)] transform-gpu z-20 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/collage:-translate-x-3.5 group-data-[expanded=true]/collage:-translate-x-3.5"
                  style={{ contain: 'layout paint' }}
                >
                  {REVIEW_STORIES.map((story, idx) => (
                    <div
                      key={`${story.id}-p1`}
                      className={`review-p1-wrap absolute inset-0 overflow-hidden ${reducedMotion ? (idx === reducedIdx ? 'opacity-100 z-10' : 'opacity-0 z-0') : ''
                        }`}
                    >
                      <div className="review-p1-img relative w-full h-full">
                        <Image
                          src={story.images[0].src}
                          alt={story.images[0].alt}
                          fill
                          sizes="(max-width: 768px) 260px, 330px"
                          quality={75}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          className="object-cover object-center"
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pointer-events-none absolute inset-0 z-30 bg-gradient-to-t from-black/20 via-transparent to-white/10" />
                </div>

                {/* LAYER 3 (Foreground Closest Plane): Photo 3 — Smoothly glides outward down-right (Pure CSS, 0 re-renders) */}
                <div
                  className="absolute right-0 bottom-[2%] w-[47%] h-[44%] rounded-2xl overflow-hidden bg-[#EAE3DA] border-[1.5px] border-white/95 shadow-[0_24px_50px_-12px_rgba(28,25,23,0.26)] transform-gpu z-30 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/collage:translate-x-3.5 group-hover/collage:translate-y-3 group-data-[expanded=true]/collage:translate-x-3.5 group-data-[expanded=true]/collage:translate-y-3"
                  style={{ contain: 'layout paint' }}
                >
                  {REVIEW_STORIES.map((story, idx) => (
                    <div
                      key={`${story.id}-p3`}
                      className={`review-p3-wrap absolute inset-0 overflow-hidden ${reducedMotion ? (idx === reducedIdx ? 'opacity-100 z-10' : 'opacity-0 z-0') : ''
                        }`}
                    >
                      <div className="review-p3-img relative w-full h-full">
                        <Image
                          src={story.images[2].src}
                          alt={story.images[2].alt}
                          fill
                          sizes="(max-width: 768px) 220px, 270px"
                          quality={75}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          className="object-cover object-center"
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pointer-events-none absolute inset-0 z-30 bg-gradient-to-tl from-black/15 via-transparent to-white/15" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
