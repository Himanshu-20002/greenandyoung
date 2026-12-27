'use client'

import React, { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Star, ChevronLeft, ChevronRight, PenLine, X, CheckCircle2 } from 'lucide-react'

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
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg', alt: 'Fluted acoustic living room at Godrej Woods' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/dining-suite.jpg', alt: 'Monolith quartzite dining suite' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg', alt: 'Bespoke master bedroom sanctuary' },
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
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg', alt: 'German precision quartz island kitchen' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen-2.jpg', alt: 'Concealed appliance wall cabinetry' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/dining-suite.jpg', alt: 'Formal dining area handover' },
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
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/mandir-sanctuary.jpg', alt: 'Backlit translucent onyx Mandir sanctuary' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/mandir-sanctuary-2.jpg', alt: 'Brass jaali puja room detail' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg', alt: 'Double-height villa living lounge' },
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
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/interiors/walkin-wardrobe.jpg', alt: 'Fluted glass walk-in wardrobe atelier' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/walkin-wardrobe-2.jpg', alt: 'Custom sensor-lit dressing suite' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/spa-bathroom.jpg', alt: 'Calacatta marble spa bathroom' },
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
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite-2.jpg', alt: 'Ambient cove-lit master suite' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/spa-bathroom.jpg', alt: 'Luxury spa bath sanctuary' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/interiors/walkin-wardrobe.jpg', alt: 'Walk-in wardrobe craftsmanship' },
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
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/media-lounge.jpg', alt: 'Acoustic midnight private cinema lounge' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg', alt: 'Luxury residence living area' },
      { src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg', alt: 'PU finish modular kitchen' },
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

  // Lightweight Write a Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewName, setReviewName] = useState('')
  const [reviewProperty, setReviewProperty] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewSubmitted, setReviewSubmitted] = useState(false)

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewName.trim() || !reviewText.trim()) return
    setReviewSubmitting(true)
    try {
      await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: reviewName.trim(),
          email: 'review@greenandyoung.in',
          subject: `Homeowner Review (${reviewRating}/5 Stars) — ${reviewProperty.trim() || 'Delhi NCR'}`,
          message: reviewText.trim(),
        }),
      }).catch(() => {})
    } finally {
      setReviewSubmitting(false)
      setReviewSubmitted(true)
    }
  }

  const closeReviewModal = () => {
    setReviewModalOpen(false)
    setTimeout(() => {
      setReviewSubmitted(false)
      setReviewName('')
      setReviewProperty('')
      setReviewText('')
      setReviewRating(5)
    }, 250)
  }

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

      // Initial state: Story 0 visible, Stories 1..N words tucked cleanly beneath baseline masks
      textEls.forEach((el, i) => {
        const isFirst = i === 0
        const words = el.querySelectorAll<HTMLElement>('.review-word')
        const avatar = el.querySelector<HTMLElement>('.review-avatar')
        const meta = el.querySelector<HTMLElement>('.review-meta')

        gsap.set(el, {
          autoAlpha: isFirst ? 1 : 0,
          force3D: true,
        })
        gsap.set(words, {
          yPercent: isFirst ? 0 : 115,
          opacity: isFirst ? 1 : 0,
          force3D: true,
        })
        if (avatar) {
          gsap.set(avatar, {
            scale: isFirst ? 1 : 0.85,
            opacity: isFirst ? 1 : 0,
            force3D: true,
          })
        }
        if (meta) {
          gsap.set(meta, {
            y: isFirst ? 0 : 16,
            opacity: isFirst ? 1 : 0,
            force3D: true,
          })
        }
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
        const outWords = textEls[i].querySelectorAll<HTMLElement>('.review-word')
        const outAvatar = textEls[i].querySelector<HTMLElement>('.review-avatar')
        const outMeta = textEls[i].querySelector<HTMLElement>('.review-meta')

        const inWords = textEls[i + 1].querySelectorAll<HTMLElement>('.review-word')
        const inAvatar = textEls[i + 1].querySelector<HTMLElement>('.review-avatar')
        const inMeta = textEls[i + 1].querySelector<HTMLElement>('.review-meta')

        // Outgoing quote words cascade upward out of their baseline mask
        tl.to(
          outWords,
          {
            yPercent: -115,
            opacity: 0,
            duration: 0.25,
            stagger: { each: 0.005, from: 'start' },
            ease: 'power2.in',
          },
          t + 0.05
        )
        if (outAvatar || outMeta) {
          tl.to(
            [outAvatar, outMeta].filter(Boolean),
            { y: -12, opacity: 0, duration: 0.22, ease: 'power2.in' },
            t + 0.08
          )
        }
        tl.set(textEls[i], { autoAlpha: 0 }, t + 0.36)

        // Incoming quote words rise cleanly from beneath their baseline mask
        tl.set(textEls[i + 1], { autoAlpha: 1 }, t + 0.29)
        tl.fromTo(
          inWords,
          { yPercent: 115, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.36,
            stagger: { each: 0.01, from: 'start' },
            ease: 'power3.out',
          },
          t + 0.3
        )
        if (inAvatar) {
          tl.fromTo(
            inAvatar,
            { scale: 0.85, opacity: 0, y: 0 },
            { scale: 1, opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' },
            t + 0.44
          )
        }
        if (inMeta) {
          tl.fromTo(
            inMeta,
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out' },
            t + 0.46
          )
        }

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
          } w-full overflow-hidden flex items-start pt-20 pb-5 sm:pt-24 lg:items-center lg:py-16`}
      >
        <div
          ref={stageRef}
          className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 lg:px-10 will-change-transform"
        >
          {/* Mobile-Only Top Editorial Header Strip (Eliminates awkward top dead space under navbar) */}
          <div className="flex lg:hidden items-center justify-between gap-2 mb-3.5 sm:mb-5">
            <div className="inline-flex items-center gap-2">
              <span className="h-px w-5 bg-[#B59250]" aria-hidden="true" />
              <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#8C6D3F] font-semibold">
                Client Stories
              </span>
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-[#E7DFD5] shadow-2xs">
              <Star size={10} className="fill-[#C5A880] text-[#C5A880]" />
              <span className="text-[10px] font-mono font-semibold text-[#1C1917]">4.7</span>
              <span className="text-[#C5A880]/70 text-[10px]">·</span>
              <span className="text-[9.5px] font-mono text-[#78716C]">500+ Homes</span>
            </div>
          </div>

          {/* Responsive 12-Column Editorial Split: Review Text Left · Scattered 3-Photo Collage Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 lg:gap-14 items-center">
            {/* LEFT COLUMN: Uncluttered Editorial Review */}
            <div className="lg:col-span-6 flex flex-col justify-between order-2 lg:order-1">
              {/* Quiet Eyebrow + Trust Rating (Desktop Only — Mobile uses top header strip above collage) */}
              <div className="hidden lg:flex flex-wrap items-center gap-3 mb-9">
                <span className="h-px w-6 bg-[#C5A880]" aria-hidden="true" />
                <span className="text-xs font-mono uppercase tracking-[0.26em] text-[#8C6D3F] font-semibold">
                  Client Stories
                </span>
                <span className="text-[#C5A880]/60" aria-hidden="true">·</span>
                <div className="inline-flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={11} className="fill-[#C5A880] text-[#C5A880]" />
                  ))}
                  <span className="ml-1 text-[11px] font-mono text-[#78716C]">
                    4.7 · 500+ Homes
                  </span>
                </div>
              </div>

              {/* Stacked Scroll-Scrubbed Review Layers (Framed Editorial Card on Mobile, Frameless on Desktop) */}
              <div className="relative rounded-2xl lg:rounded-none bg-white/85 lg:bg-transparent border border-[#E7DFD5] lg:border-0 p-4 sm:p-5 lg:p-0 shadow-[0_14px_34px_-16px_rgba(140,109,63,0.16)] lg:shadow-none">
                <div className="relative min-h-[185px] sm:min-h-[215px] lg:min-h-[255px]">
                {REVIEW_STORIES.map((story, idx) => {
                  const words = `“${story.text}”`.split(' ')
                  return (
                    <div
                      key={story.id}
                      className={`review-text-layer absolute inset-0 flex flex-col justify-between ${
                        reducedMotion ? (idx === reducedIdx ? 'opacity-100' : 'opacity-0 pointer-events-none') : ''
                      }`}
                    >
                      <blockquote className="text-base sm:text-xl md:text-2xl lg:text-[27px] font-serif italic font-normal text-[#1C1917] leading-[1.42] sm:leading-[1.45] tracking-[-0.01em]">
                        {words.map((word, wIdx) => (
                          <span
                            key={wIdx}
                            className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em] pl-[0.04em] -ml-[0.04em] pr-[0.12em] mr-[0.14em]"
                          >
                            <span className="review-word inline-block will-change-transform">
                              {word}
                            </span>
                          </span>
                        ))}
                      </blockquote>

                      {/* Homeowner Attribution */}
                      <div className="mt-3.5 pt-3 lg:pt-0 lg:mt-7 border-t border-[#F0E9E0] lg:border-0 flex items-center gap-3">
                        <div className="review-avatar w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1C1917] text-[#DFBA73] font-serif font-bold text-xs flex items-center justify-center shrink-0 will-change-transform ring-2 ring-[#DFBA73]/25 lg:ring-0">
                          {story.initials}
                        </div>
                        <div className="review-meta min-w-0 will-change-transform">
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
                  )
                })}
                </div>
              </div>

              {/* Minimal Navigation + Scrubbed Progress Rail + Quiet CTA */}
              <div className="mt-3.5 sm:mt-6 lg:mt-10 pt-3 sm:pt-5 lg:pt-6 border-t border-[#E7E3DC]/80 lg:border-[#E7E3DC] flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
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
                  onClick={() => setReviewModalOpen(true)}
                  aria-label="Write a review"
                  title="Write a review"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[#D8D0C5] bg-transparent hover:bg-[#1C1917] hover:text-[#FAF8F5] hover:border-[#1C1917] text-[#8C6D3F] flex items-center justify-center transition-colors duration-300 cursor-pointer"
                >
                  <PenLine className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
                className="group/collage relative w-full h-[275px] sm:h-[360px] lg:h-[520px] max-w-[580px] mx-auto cursor-pointer touch-manipulation"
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
                <div className="pointer-events-none inline-flex items-center gap-1.5 sm:gap-2 absolute left-0 top-[2.5%] sm:top-[4.5%] z-20">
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
      {/* Write a Review Luxury Modal */}
      {reviewModalOpen && (
        <div
          onClick={closeReviewModal}
          className="fixed inset-0 z-50 bg-[#12100E]/65 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Write a Review"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl bg-[#FAF8F5] border border-[#E3D8CE] shadow-2xl p-6 sm:p-7 text-[#1C1917]"
          >
            <button
              type="button"
              onClick={closeReviewModal}
              aria-label="Close review modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-[#E3D8CE] bg-white hover:bg-[#1C1917] hover:text-[#FAF8F5] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {reviewSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#F1E9E2] border border-[#C5A880]/50 flex items-center justify-center mx-auto text-[#8C6D3F]">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-serif font-medium text-[#1C1917]">
                  Thank You for Sharing
                </h3>
                <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                  Your review has been received by the Green &amp; Young atelier team. We truly appreciate your trust.
                </p>
                <button
                  type="button"
                  onClick={closeReviewModal}
                  className="mt-2 inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#1C1917] hover:bg-[#8C6D3F] text-[#FAF8F5] text-xs font-mono uppercase tracking-[0.18em] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-1 mb-5">
                  <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#8C6D3F] font-semibold">
                    Client Stories
                  </span>
                  <h3 className="text-2xl font-serif font-medium text-[#1C1917]">
                    Write a <span className="italic text-[#8C6D3F]">Review</span>
                  </h3>
                </div>

                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  {/* Star Rating Selector */}
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#78716C] mb-1.5">
                      Your Rating
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                          className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            size={20}
                            className={
                              star <= reviewRating
                                ? 'fill-[#C5A880] text-[#C5A880]'
                                : 'text-[#D6CFC5]'
                            }
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#78716C] mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="e.g. Vikram & Neha Malhotra"
                      className="w-full rounded-xl bg-white border border-[#E3D8CE] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#8C6D3F]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#78716C] mb-1">
                      Residence / Society
                    </label>
                    <input
                      type="text"
                      value={reviewProperty}
                      onChange={(e) => setReviewProperty(e.target.value)}
                      placeholder="e.g. ATS Knightsbridge, Noida"
                      className="w-full rounded-xl bg-white border border-[#E3D8CE] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#8C6D3F]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#78716C] mb-1">
                      Your Experience *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share how your space turned out..."
                      className="w-full rounded-xl bg-white border border-[#E3D8CE] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#8C6D3F] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full py-3 rounded-full bg-[#1C1917] hover:bg-[#8C6D3F] disabled:opacity-60 text-[#FAF8F5] text-xs font-mono uppercase tracking-[0.2em] transition-colors cursor-pointer"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
