'use client'

import React, { memo, useState, useEffect, useRef } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'

export type EmblemStyle =
  | 'wing'
  | 'blade'
  | 'wordmark'
  | 'seal'
  | 'lattice'
  | 'oval-crest'
  | 'shield'
  | 'monogram'
  | 'sculpt'
  | 'ribbon'

export interface BrandPartner {
  id: string
  name: string
  subLabel: string
  category: string
  style: EmblemStyle
}

export interface BrandCollection {
  id: string
  label: string
  brands: BrandPartner[]
}

/**
 * Easily editable brand directory — swap any name, subLabel, category, or emblem style
 * and it automatically inherits the monochrome Parisian editorial aesthetic.
 */
export const DEFAULT_BRAND_COLLECTIONS: BrandCollection[] = [
  {
    id: 'hardware-surfaces',
    label: '01 · Hardware & Surfaces',
    brands: [
      { id: 'blum', name: 'blum', subLabel: 'AUSTRIA', category: 'Austrian Motion Hardware', style: 'wing' },
      { id: 'hettich', name: 'HETTICH', subLabel: 'GERMANY', category: 'German Hardware Systems', style: 'blade' },
      { id: 'hafele', name: 'HÄFELE', subLabel: 'GERMANY', category: 'Architectural Fittings', style: 'wordmark' },
      { id: 'saint-gobain', name: 'SAINT-GOBAIN', subLabel: 'PARIS · EST. 1665', category: 'Glass & Architectural Mirrors', style: 'seal' },
      { id: 'kohler', name: 'KOHLER', subLabel: 'EST. 1873', category: 'Designer Sanitaryware', style: 'lattice' },
      { id: 'asian-paints', name: 'ASIAN PAINTS', subLabel: 'ROYALE', category: 'Royale Luxury Finishes', style: 'oval-crest' },
      { id: 'centuryply', name: 'CENTURYPLY', subLabel: 'MARINE BWP', category: 'BWP Marine Plywood', style: 'shield' },
      { id: 'greenlam', name: 'GREENLAM', subLabel: 'ARCHITECTURAL SURFACES', category: 'Luxury Laminates', style: 'monogram' },
      { id: 'grohe', name: 'GROHE', subLabel: 'PURE FREUDE', category: 'German Bath Architecture', style: 'sculpt' },
      { id: 'jaquar', name: 'JAQUAR', subLabel: 'ARTIZE LUXURY', category: 'Luxury Bath & Wellness', style: 'ribbon' },
    ],
  },
  {
    id: 'stone-lighting-smart',
    label: '02 · Stone, Lighting & Smart',
    brands: [
      { id: 'bosch', name: 'BOSCH', subLabel: 'GERMANY', category: 'Built-In Kitchen Appliances', style: 'wing' },
      { id: 'siemens', name: 'SIEMENS', subLabel: 'STUDIOLINE', category: 'Precision Smart Appliances', style: 'blade' },
      { id: 'silestone', name: 'SILESTONE', subLabel: 'SPAIN', category: 'Quartz Monolith Surfaces', style: 'wordmark' },
      { id: 'kajaria', name: 'KAJARIA', subLabel: 'ITALIAN SLABS', category: 'Large-Format Porcelain Slabs', style: 'seal' },
      { id: 'lutron', name: 'LUTRON', subLabel: 'EST. 1961', category: 'Circadian Smart Lighting', style: 'lattice' },
      { id: 'ddecor', name: "D'DECOR", subLabel: 'COUTURE', category: 'Luxury Drapery & Textiles', style: 'oval-crest' },
      { id: 'ebco', name: 'EBCO', subLabel: 'PRECISION', category: 'Architectural Hardware', style: 'shield' },
      { id: 'merino', name: 'MERINO', subLabel: 'LUXURY PANELS', category: 'Designer Laminates & Veneers', style: 'monogram' },
      { id: 'schneider', name: 'SCHNEIDER', subLabel: 'AUTOMATION', category: 'Smart Home Controls', style: 'sculpt' },
      { id: 'philips', name: 'PHILIPS', subLabel: 'ARCHITECTURAL', category: 'Bespoke Mood Lighting', style: 'ribbon' },
    ],
  },
]

/** Reusable monochrome Parisian SVG emblem renderer driven by brand data (memoized for zero re-diff) */
const BrandEmblemSVG = memo(function BrandEmblemSVG({ brand }: { brand: BrandPartner }) {
  const initial = brand.name.trim().charAt(0).toUpperCase()
  const safeId = brand.id.replace(/[^a-zA-Z0-9_-]/g, '')

  switch (brand.style) {
    case 'wing':
      return (
        <svg viewBox="0 0 180 96" className="w-36 sm:w-40 h-20 overflow-visible" fill="none" aria-hidden="true">
          <path
            d="M 42 26 C 68 24, 90 36, 118 46 C 95 44, 78 38, 60 35 C 68 41, 76 46, 86 50 C 70 48, 56 42, 42 26 Z"
            fill="currentColor"
          />
          <path
            d="M 96 42 C 114 38, 132 42, 148 52 C 128 49, 112 48, 96 48 Z"
            fill="currentColor"
          />
          <text
            x="90"
            y="72"
            textAnchor="middle"
            fill="currentColor"
            className="font-sans font-black tracking-[0.14em]"
            fontSize="16"
          >
            {brand.name}
          </text>
          <text
            x="90"
            y="85"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.65"
            className="font-mono tracking-[0.34em]"
            fontSize="7"
          >
            {brand.subLabel}
          </text>
        </svg>
      )

    case 'blade':
      return (
        <svg viewBox="0 0 180 96" className="w-36 sm:w-40 h-20 overflow-visible" fill="none" aria-hidden="true">
          <path
            d="M 66 44 C 78 30, 96 22, 114 14 C 108 26, 98 36, 82 44 Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 76 39 L 106 20 M 82 41 L 108 26 M 88 43 L 106 34"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <text
            x="90"
            y="67"
            textAnchor="middle"
            fill="currentColor"
            className="font-sans font-extrabold tracking-[0.16em]"
            fontSize="16"
          >
            {brand.name}
          </text>
          <text
            x="90"
            y="80"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.62"
            className="font-mono tracking-[0.32em]"
            fontSize="6.5"
          >
            {brand.subLabel}
          </text>
        </svg>
      )

    case 'wordmark':
      return (
        <svg viewBox="0 0 180 96" className="w-36 sm:w-40 h-20 overflow-visible" fill="none" aria-hidden="true">
          <text
            x="90"
            y="50"
            textAnchor="middle"
            fill="currentColor"
            className="font-sans font-extrabold tracking-[0.2em]"
            fontSize="16.5"
          >
            {brand.name}
          </text>
          <text
            x="90"
            y="67"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.72"
            className="font-sans font-medium tracking-[0.42em]"
            fontSize="7.5"
          >
            {brand.subLabel}
          </text>
        </svg>
      )

    case 'seal':
      return (
        <svg viewBox="0 0 120 120" className="w-24 sm:w-28 h-24 overflow-visible" fill="none" aria-hidden="true">
          <defs>
            <path id={`sealTop-${safeId}`} d="M 18,60 A 42,42 0 1,1 102,60" />
            <path id={`sealBot-${safeId}`} d="M 102,60 A 42,42 0 1,1 18,60" />
          </defs>
          <text fill="currentColor" fontSize="6.6" letterSpacing="2.4" className="font-sans font-semibold uppercase">
            <textPath href={`#sealTop-${safeId}`} startOffset="50%" textAnchor="middle">
              {brand.name}
            </textPath>
          </text>
          <text fill="currentColor" fontSize="5.8" letterSpacing="2.4" opacity="0.75" className="font-mono uppercase">
            <textPath href={`#sealBot-${safeId}`} startOffset="50%" textAnchor="middle">
              {brand.subLabel}
            </textPath>
          </text>
          <circle cx="60" cy="60" r="24" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" opacity="0.6" />
          <path d="M 45 68 L 45 56 A 15 15 0 0 1 75 56 L 75 68" stroke="currentColor" strokeWidth="1.4" />
          <path d="M 52 68 L 60 48 L 68 68 M 54 62 L 66 62" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="42" y1="68" x2="78" y2="68" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      )

    case 'lattice':
      return (
        <svg viewBox="0 0 130 120" className="w-28 sm:w-32 h-24 overflow-visible" fill="none" aria-hidden="true">
          <circle cx="65" cy="60" r="36" stroke="currentColor" strokeWidth="1.1" strokeDasharray="16 5" />
          <ellipse cx="65" cy="60" rx="44" ry="26" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" opacity="0.75" />
          <ellipse cx="65" cy="60" rx="26" ry="44" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" opacity="0.75" />
          <text
            x="65"
            y="59"
            textAnchor="middle"
            fill="currentColor"
            className="font-serif font-bold tracking-[0.2em]"
            fontSize="10.5"
          >
            {brand.name}
          </text>
          <text
            x="65"
            y="70"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.65"
            className="font-mono tracking-[0.26em]"
            fontSize="6"
          >
            {brand.subLabel}
          </text>
        </svg>
      )

    case 'oval-crest':
      return (
        <svg viewBox="0 0 120 120" className="w-24 sm:w-28 h-24 overflow-visible" fill="none" aria-hidden="true">
          <ellipse cx="60" cy="60" rx="33" ry="43" stroke="currentColor" strokeWidth="1.1" />
          <ellipse cx="60" cy="60" rx="29" ry="39" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2.5 2.5" opacity="0.7" />
          <path d="M 52 34 L 55 28 L 60 32 L 65 28 L 68 34 Z" fill="currentColor" />
          <text
            x="60"
            y="55"
            textAnchor="middle"
            fill="currentColor"
            className="font-serif font-bold tracking-[0.14em]"
            fontSize="9"
          >
            {brand.subLabel}
          </text>
          <line x1="42" y1="61" x2="78" y2="61" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
          <text
            x="60"
            y="71"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.82"
            className="font-sans font-semibold tracking-[0.1em]"
            fontSize="6.4"
          >
            {brand.name}
          </text>
        </svg>
      )

    case 'shield':
      return (
        <svg viewBox="0 0 120 120" className="w-24 sm:w-28 h-24 overflow-visible" fill="none" aria-hidden="true">
          <defs>
            <path id={`shieldArc-${safeId}`} d="M 24,58 A 36,36 0 0,1 96,58" />
          </defs>
          <circle cx="60" cy="60" r="39" stroke="currentColor" strokeWidth="1.3" />
          <text fill="currentColor" fontSize="6.5" letterSpacing="2" className="font-sans font-bold uppercase">
            <textPath href={`#shieldArc-${safeId}`} startOffset="50%" textAnchor="middle">
              {brand.name}
            </textPath>
          </text>
          <path d="M 60 43 L 62 49 L 68 50 L 62 52 L 60 58 L 58 52 L 52 50 L 58 49 Z" fill="currentColor" />
          <circle cx="48" cy="62" r="2.2" fill="currentColor" />
          <circle cx="60" cy="65" r="2.2" fill="currentColor" />
          <circle cx="72" cy="62" r="2.2" fill="currentColor" />
          <path
            d="M 38 84 C 46 72, 54 78, 60 72 C 66 78, 74 72, 82 84"
            stroke="currentColor"
            strokeWidth="1.4"
            fill="currentColor"
            fillOpacity="0.18"
          />
        </svg>
      )

    case 'monogram':
      return (
        <svg viewBox="0 0 160 110" className="w-32 sm:w-36 h-22 overflow-visible" fill="none" aria-hidden="true">
          {/* Bold monolithic emblem box + initial */}
          <rect x="60" y="14" width="40" height="40" rx="8" fill="currentColor" />
          <text
            x="80"
            y="43"
            textAnchor="middle"
            fill="#F1E9E2"
            className="font-serif font-black"
            fontSize="26"
          >
            {initial}
          </text>
          <text
            x="80"
            y="77"
            textAnchor="middle"
            fill="currentColor"
            className="font-sans font-extrabold tracking-[0.18em]"
            fontSize="13.5"
          >
            {brand.name}
          </text>
          <text
            x="80"
            y="90"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.68"
            className="font-sans font-semibold tracking-[0.24em]"
            fontSize="6.2"
          >
            {brand.subLabel}
          </text>
        </svg>
      )

    case 'sculpt':
      return (
        <svg viewBox="0 0 170 110" className="w-36 sm:w-40 h-22 overflow-visible" fill="none" aria-hidden="true">
          <path d="M 60 54 L 88 22 L 92 38 L 114 48 L 86 58 L 80 48 Z" fill="currentColor" />
          <text
            x="85"
            y="78"
            textAnchor="middle"
            fill="currentColor"
            className="font-sans font-black italic tracking-[0.18em]"
            fontSize="15.5"
          >
            {brand.name}
          </text>
          <text
            x="85"
            y="91"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.68"
            className="font-sans font-semibold tracking-[0.28em]"
            fontSize="6.4"
          >
            {brand.subLabel}
          </text>
        </svg>
      )

    case 'ribbon':
    default:
      return (
        <svg viewBox="0 0 150 110" className="w-32 sm:w-36 h-22 overflow-visible" fill="none" aria-hidden="true">
          <path
            d="M 64 20 C 78 16, 94 26, 90 42 C 87 52, 72 56, 62 50 C 56 46, 56 38, 62 36 C 68 34, 72 42, 78 40 C 83 38, 82 28, 74 26"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 58 48 C 68 62, 92 60, 96 42"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
          <text
            x="75"
            y="76"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.72"
            className="font-sans font-medium tracking-[0.3em]"
            fontSize="6.8"
          >
            {brand.subLabel}
          </text>
          <text
            x="75"
            y="93"
            textAnchor="middle"
            fill="currentColor"
            className="font-sans font-light tracking-[0.22em]"
            fontSize="14.5"
          >
            {brand.name}
          </text>
        </svg>
      )
  }
})

interface BrandShowcaseProps {
  collections?: BrandCollection[]
}

export function BrandShowcase({ collections = DEFAULT_BRAND_COLLECTIONS }: BrandShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const isPausedRef = useRef(false)
  const isVisibleNow = useInView(sectionRef, { amount: 0.1 })
  const reducedMotion = useReducedMotion() ?? false

  const [activeCollectionIdx, setActiveCollectionIdx] = useState(0)
  const currentCollection = collections[activeCollectionIdx] ?? collections[0]

  // Scroll-linked left -> right sunlit architectural beam (1 GPU transform layer, 0 layout reads)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const lightX = useTransform(scrollYProgress, [0, 1], ['-35%', '115%'])

  // Gentle auto-cycle between brand collections when in view and not hovered
  useEffect(() => {
    if (collections.length <= 1 || !isVisibleNow || reducedMotion) return
    const timer = setInterval(() => {
      if (!isPausedRef.current) {
        setActiveCollectionIdx((prev) => (prev + 1) % collections.length)
      }
    }, 6500)
    return () => clearInterval(timer)
  }, [collections.length, isVisibleNow, reducedMotion])

  return (
    <section
      ref={sectionRef}
      onMouseEnter={() => {
        isPausedRef.current = true
      }}
      onMouseLeave={() => {
        isPausedRef.current = false
      }}
      aria-label="Global Architectural & Material Partners"
      className="relative w-full py-20 sm:py-24 md:py-32 bg-[#F1E9E2] border-y border-[#E3D8CE] overflow-hidden select-none"
      style={{ contain: 'layout style paint' }}
    >
      {/* Scroll-Driven Diagonal Parisian Atelier Sunbeams (Single DOM gradient + static bottom fade = 0 mask passes) */}
      {!reducedMotion && (
        <div
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <motion.div
            style={{ x: lightX }}
            className="absolute -top-32 left-0 w-[62vw] min-w-[420px] max-w-[820px] h-[175%] will-change-transform"
          >
            {/* Single-layer multi-shaft diagonal beam (eliminates 4x translucent overdraw) */}
            <div
              className="w-full h-full -skew-x-[34deg]"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,253,249,0) 0%, rgba(255,253,249,0.46) 13%, rgba(255,253,249,0.12) 20%, rgba(255,253,249,0.68) 41%, rgba(255,253,249,0.18) 59%, rgba(255,253,249,0.44) 70%, rgba(255,253,249,0) 86%)',
              }}
            />
          </motion.div>

          {/* Static bottom-fade wash replaces expensive CSS mask-image compositing */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(241,233,226,0) 52%, rgba(241,233,226,0.88) 90%, #F1E9E2 100%)',
            }}
          />
        </div>
      )}

      <div className="relative z-10 w-full px-4 sm:px-8 lg:px-30">
        {/* Asymmetric Parisian Editorial Header (Instant render, zero scroll-delay wait) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-12 mb-14 sm:mb-18 md:mb-20">
          <h2 className="text-4xl sm:text-5xl md:text-[56px] font-serif font-light text-[#1C1917] leading-[1.06] tracking-[-0.02em]">
            Partners who shape
            <br />
            our <span className="italic font-normal text-[#1C1917]">craft.</span>
          </h2>

          <div className="flex flex-col items-start md:items-end gap-4">
            <p className="text-xs sm:text-[13px] text-[#4A4541] leading-[1.65] max-w-[290px] md:text-right font-normal">
              Curated architectural partnerships across German joinery, European surfaces, and smart living — certified for 10-year permanence.
            </p>

            {/* Minimal Editorial Collection Switcher (Pure CSS underline, zero layoutId projection) */}
            {collections.length > 1 && (
              <div className="inline-flex items-center gap-4 border-b border-[#1C1917]/15 pb-1.5">
                {collections.map((col, idx) => {
                  const isActive = idx === activeCollectionIdx
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setActiveCollectionIdx(idx)}
                      className={`relative text-[10px] font-mono uppercase tracking-[0.2em] transition-colors duration-200 cursor-pointer pb-1 ${
                        isActive
                          ? 'text-[#1C1917] font-semibold'
                          : 'text-[#1C1917]/40 hover:text-[#1C1917]/75'
                      }`}
                    >
                      {col.label}
                      <span
                        className={`absolute inset-x-0 -bottom-[7px] h-[1.5px] bg-[#1C1917] origin-left transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isActive ? 'scale-x-100' : 'scale-x-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* 2x5 Monochrome Ink-Black Brand Field (Single lightweight fade on switch, 0 per-item motion overhead) */}
        <div className="min-h-[340px] sm:min-h-[320px] flex items-center max-w-6xl mx-auto">
          <motion.div
            key={currentCollection.id}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-12 sm:gap-y-16 gap-x-6 sm:gap-x-10 items-center justify-items-center"
          >
            {currentCollection.brands.map((brand) => (
              <button
                key={brand.id}
                type="button"
                className="group relative flex flex-col items-center justify-center w-full py-3 cursor-pointer focus:outline-none text-[#1C1917]"
                aria-label={`${brand.name} — ${brand.category}`}
              >
                {/* Data-Driven Monochrome SVG Emblem (100% GPU translate-only — zero per-frame SVG color/scale re-rasterization) */}
                <div className="relative z-10 flex items-center justify-center text-[#1C1917] transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:text-[#7A5B2B] group-focus-visible:-translate-y-1.5 group-focus-visible:text-[#7A5B2B]">
                  <BrandEmblemSVG brand={brand} />
                </div>

                {/* Quiet Editorial Italic Serif Specialty Title (100% GPU transform + opacity glide) */}
                <div className="relative z-10 mt-2 h-5 flex items-center justify-center opacity-0 translate-y-1 transform-gpu transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
                  <span className="text-[11px] sm:text-xs font-serif italic text-[#7A5B2B] whitespace-nowrap tracking-wide">
                    {brand.category}
                  </span>
                </div>
              </button>
            ))}
          </motion.div>
        </div>

        {/* Minimal Editorial Footer Corner Anchors */}
        <div className="mt-14 sm:mt-18 pt-6 border-t border-[#1C1917]/10 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-[#57534E]">
          <span>Material Ateliers · 20+ Global Brands</span>
          <span>10-Year Certified Partners</span>
        </div>
      </div>
    </section>
  )
}
