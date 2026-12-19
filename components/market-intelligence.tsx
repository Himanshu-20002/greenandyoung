'use client'

import React, { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react'
import {
  ARTICLES,
  CATEGORIES,
} from '@/lib/market-intelligence-data'

export function MarketIntelligence() {
  const sectionRef = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion() ?? false
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const lightX = useTransform(scrollYProgress, [0, 1], ['-35%', '115%'])

  const [selectedCategory, setSelectedCategory] = useState<string>('All Insights')
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [activeIndex, setActiveIndex] = useState(0)

  const filteredArticles =
    selectedCategory === 'All Insights'
      ? ARTICLES
      : ARTICLES.filter((item) => item.category === selectedCategory)

  const updateScrollState = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 15)
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 15)

    const firstCard = scrollRef.current.firstElementChild as HTMLElement | null
    if (firstCard) {
      const step = firstCard.offsetWidth + 20
      const idx = Math.round(scrollLeft / step)
      setActiveIndex(Math.min(idx, Math.max(0, filteredArticles.length - 1)))
    }
  }

  useEffect(() => {
    updateScrollState()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)
    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [filteredArticles])

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return
    const el = scrollRef.current
    const firstCard = el.firstElementChild as HTMLElement | null
    const step = firstCard ? firstCard.offsetWidth + 20 : 380
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    })
  }

  const scrollToIndex = (index: number) => {
    if (!scrollRef.current) return
    const el = scrollRef.current
    const firstCard = el.firstElementChild as HTMLElement | null
    const step = firstCard ? firstCard.offsetWidth + 20 : 380
    el.scrollTo({
      left: index * step,
      behavior: 'smooth',
    })
  }

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat)
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' })
    }
  }

  return (
    <section
      ref={sectionRef}
      id="market-intelligence"
      className="relative w-full py-14 sm:py-18 md:py-24 overflow-hidden select-none bg-[#F1E9E2] border-t border-[#E3D8CE] text-[#1C1917]"
      style={{ contain: 'layout style paint' }}
    >
      {/* Scroll-Driven Diagonal Parisian Atelier Sunbeams + Seamless Bottom Fade to Ivory-White (#FAF8F5) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        {!reducedMotion && (
          <motion.div
            style={{ x: lightX }}
            className="absolute -top-32 left-0 w-[62vw] min-w-[420px] max-w-[820px] h-[175%] will-change-transform"
          >
            <div
              className="w-full h-full -skew-x-[34deg]"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,253,249,0) 0%, rgba(255,253,249,0.46) 13%, rgba(255,253,249,0.12) 20%, rgba(255,253,249,0.68) 41%, rgba(255,253,249,0.18) 59%, rgba(255,253,249,0.44) 70%, rgba(255,253,249,0) 86%)',
              }}
            />
          </motion.div>
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(250,248,245,0) 58%, rgba(250,248,245,0.72) 84%, #FAF8F5 100%)',
          }}
        />
      </div>

      {/* Full-width Panoramic Container */}
      <div className="relative z-10 w-full max-w-[1700px] mx-auto px-4 sm:px-8 md:px-12">
        {/* Wide Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-14">
          {/* Left: Eyebrow + Parisian Editorial Serif Typography */}
          <div className="space-y-4 max-w-2xl">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-3">
                <span className="block w-8 h-px bg-[#8C6D3F]" aria-hidden="true" />
                <span className="text-[#8C6D3F] text-[10px] sm:text-xs font-mono font-semibold tracking-[0.28em] uppercase">
                  Market Intelligence
                </span>
              </div>
              <h2 className="text-4xl sm:text-5xl md:text-[56px] font-serif font-light text-[#1C1917] leading-[1.06] tracking-[-0.02em]">
                Latest Insights
                <br />
                &amp; <span className="italic font-normal text-[#8C6D3F]">Articles.</span>
              </h2>
            </div>

            {/* Lightweight Architectural Interior Blueprint Motif */}
            <div className="pt-1 max-w-xl">
              <svg
                className="w-full max-w-[420px] h-11 text-[#8C6D3F]"
                viewBox="0 0 380 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path d="M20 6V12M17 9H23" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />
                <path d="M120 6V12M117 9H123" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />
                <path d="M240 6V12M237 9H243" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />

                <line x1="10" y1="9" x2="210" y2="9" stroke="#8C6D3F" strokeWidth="0.7" strokeDasharray="6 3" strokeOpacity="0.35" />
                <line x1="10" y1="38" x2="210" y2="38" stroke="#8C6D3F" strokeWidth="1" strokeOpacity="0.7" />

                <line x1="28" y1="9" x2="28" y2="38" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />
                <line x1="34" y1="9" x2="34" y2="38" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />
                <line x1="40" y1="9" x2="40" y2="38" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />
                <line x1="46" y1="9" x2="46" y2="38" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />
                <line x1="52" y1="9" x2="52" y2="38" stroke="#8C6D3F" strokeWidth="0.8" strokeOpacity="0.45" />

                <path
                  d="M72 38V21C72 14.3726 77.3726 9 84 9H106C112.627 9 118 14.3726 118 21V38"
                  stroke="#8C6D3F"
                  strokeWidth="1.2"
                />
                <line x1="85" y1="9" x2="95" y2="20" stroke="#8C6D3F" strokeWidth="0.75" strokeDasharray="1.5 1.5" />
                <circle cx="95" cy="21" r="2" fill="#8C6D3F" />

                <rect x="140" y="24" width="76" height="14" rx="1.5" stroke="#8C6D3F" strokeWidth="1" fill="none" />
                <line x1="178" y1="24" x2="178" y2="38" stroke="#8C6D3F" strokeWidth="0.7" strokeOpacity="0.65" />
                <line x1="152" y1="31" x2="166" y2="31" stroke="#8C6D3F" strokeWidth="0.75" />
                <line x1="190" y1="31" x2="204" y2="31" stroke="#8C6D3F" strokeWidth="0.75" />
                <rect x="156" y="11" width="44" height="9" rx="0.5" stroke="#8C6D3F" strokeWidth="0.7" strokeOpacity="0.6" />
              </svg>
            </div>
          </div>

          {/* Right: Subtitle Narrative & Category Filters & Controls */}
          <div className="max-w-xl lg:text-right flex flex-col lg:items-end pb-1">
            <p className="text-xs sm:text-[13.5px] text-[#4A4541] font-normal leading-relaxed">
              Authoritative architectural briefings, lifecycle material audits, and complete home intelligence curated by Green &amp; Young&apos;s senior project engineers.
            </p>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end mt-4">
              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-[background-color,color,border-color,box-shadow] duration-200 cursor-pointer ${isActive
                        ? 'bg-[#1C1917] text-[#FAF8F5] font-semibold shadow-sm'
                        : 'bg-white/75 border border-[#D8CEC3] text-[#4A4541] hover:text-[#1C1917] hover:border-[#8C6D3F]/60 hover:bg-white'
                        }`}
                    >
                      {cat}
                    </button>
                  )
                })}
              </div>

              {/* Navigation Arrows */}
              <div className="flex items-center gap-1.5 ml-1 pl-2 border-l border-[#1C1917]/15">
                <button
                  type="button"
                  onClick={() => scroll('left')}
                  disabled={!canScrollLeft}
                  aria-label="Previous article"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/80 border border-[#D8CEC3] text-[#1C1917] hover:text-[#FAF8F5] hover:bg-[#1C1917] hover:border-[#1C1917] disabled:opacity-30 disabled:pointer-events-none transition-colors duration-200 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scroll('right')}
                  disabled={!canScrollRight}
                  aria-label="Next article"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/80 border border-[#D8CEC3] text-[#1C1917] hover:text-[#FAF8F5] hover:bg-[#1C1917] hover:border-[#1C1917] disabled:opacity-30 disabled:pointer-events-none transition-colors duration-200 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Compact 3-Card Placement */}
        <div className="w-full max-w-[1240px] mx-auto">
          <div className="relative">
            <div
              ref={scrollRef}
              className="flex items-stretch gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-2"
            >
              {filteredArticles.map((article, idx) => (
                <Link
                  key={article.id}
                  href={`/market-intelligence/${article.id}`}
                  className="group relative rounded-2xl overflow-hidden bg-white border border-[#E3D8CE] hover:border-[#B59250]/70 shadow-[0_6px_24px_-10px_rgba(28,25,23,0.06)] hover:shadow-[0_20px_44px_-14px_rgba(140,109,63,0.2)] transition-[translate,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col justify-between cursor-pointer select-none shrink-0 snap-start w-[86vw] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] hover:-translate-y-1 block"
                >
                  {/* Clean Aspect Image Frame */}
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-[#EAE2D9]">
                    <Image
                      src={article.image}
                      alt={article.title}
                      fill
                      sizes="(max-width: 640px) 86vw, (max-width: 1024px) 50vw, 400px"
                      className="object-cover object-center transition-[scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                    />

                    {/* Top-Left: Crisp Ivory Category Pill */}
                    <div className="absolute top-3 left-3 z-10">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-mono tracking-wider uppercase bg-white/90 backdrop-blur-sm text-[#1C1917] border border-[#E3D8CE] shadow-xs">
                        {article.category}
                      </span>
                    </div>

                    {/* Top-Right: Editorial Index Badge */}
                    <div className="absolute top-3 right-3 z-10">
                      <span className="w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-mono font-semibold text-[#8C6D3F] border border-[#E3D8CE] flex items-center justify-center shadow-xs">
                        0{idx + 1}
                      </span>
                    </div>
                  </div>

                  {/* Card Body - Airy Editorial Typographic Balance */}
                  <div className="p-5 sm:p-6 flex flex-col justify-between flex-1 bg-white">
                    <div>
                      {/* Meta Row: Date & Read Time */}
                      <div className="flex items-center gap-2 text-[10.5px] font-mono tracking-wider text-[#8C6D3F] uppercase mb-2.5">
                        <span>{article.date}</span>
                        <span className="text-[#C5A880]">&bull;</span>
                        <span>{article.readTime}</span>
                      </div>

                      {/* Headline */}
                      <h3 className="text-base sm:text-[19px] font-serif font-medium text-[#1C1917] leading-snug tracking-tight mb-2.5 min-h-[3rem] line-clamp-2 group-hover:text-[#8C6D3F] transition-colors duration-300">
                        {article.title}
                      </h3>

                      {/* Excerpt */}
                      <p className="text-xs text-[#57534E] font-normal leading-relaxed line-clamp-2 mb-4">
                        {article.summary}
                      </p>
                    </div>

                    {/* Bottom Minimalist Action Row */}
                    <div className="pt-3.5 border-t border-[#EFE8E0] flex items-center justify-between text-xs font-medium text-[#8C6D3F]">
                      <span className="group-hover:text-[#1C1917] transition-colors duration-300">
                        Read Executive Briefing
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#8C6D3F] group-hover:text-[#1C1917] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[translate,color] duration-300" />
                    </div>
                  </div>

                  {/* Bottom Brass Animated Hairline Bar */}
                  <div className="w-full h-[2px] bg-[#F1E9E2] overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-[#C5A880] via-[#DFBA73] to-[#8C6D3F] origin-left scale-x-0 group-hover:scale-x-100 transition-[scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" />
                  </div>
                </Link>
              ))}
            </div>

            {/* Interactive Slide Pagination Indicator */}
            {filteredArticles.length > 3 && (
              <div className="flex items-center justify-center gap-1.5 mt-5">
                {filteredArticles.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => scrollToIndex(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`h-1.5 rounded-full transition-[width,background-color] duration-300 cursor-pointer ${activeIndex === i ? 'w-7 bg-[#8C6D3F]' : 'w-1.5 bg-[#1C1917]/20 hover:bg-[#1C1917]/40'
                      }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Centered CTA Pill */}
          <div className="mt-8 sm:mt-10 flex items-center justify-center">
            <Link
              href="/market-intelligence"
              className="group inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full bg-[#1C1917] hover:bg-[#8C6D3F] text-[#FAF8F5] border border-[#1C1917] hover:border-[#8C6D3F] text-xs sm:text-[13px] font-semibold tracking-wider uppercase transition-colors duration-300 shadow-sm hover:shadow-[0_12px_28px_-8px_rgba(140,109,63,0.38)]"
            >
              <span>Explore All Insights &amp; Articles</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[translate] duration-300" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
