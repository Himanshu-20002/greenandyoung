'use client'

import React, { useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { Clock, Layers, IndianRupee, ShieldCheck } from 'lucide-react'

interface AdvantageCard {
  number: string
  metric: string
  metricUnit: string
  tag: string
  title: string
  description: string
  spec: string
  icon: React.ComponentType<{ className?: string }>
}

const ADVANTAGE_CARDS: AdvantageCard[] = [
  {
    number: '01',
    metric: '45',
    metricUnit: 'DAYS',
    tag: 'TIMELINE GUARANTEE',
    title: 'Precision Execution',
    description:
      'Handed over ahead of schedule through parallel factory fabrication and site scheduling—zero last-minute scrambles.',
    spec: 'Milestone-Locked',
    icon: Clock,
  },
  {
    number: '02',
    metric: '0.5',
    metricUnit: 'MM',
    tag: 'GERMAN CNC & BLUM',
    title: 'Engineering Aesthetics',
    description:
      'Cleanroom factory joinery, PUR laser edge-banding, and Austrian motion hardware built for enduring luxury.',
    spec: '10-Yr Warranty',
    icon: Layers,
  },
  {
    number: '03',
    metric: '100',
    metricUnit: '%',
    tag: 'FIXED-PRICE BOQ',
    title: 'Zero Hidden Costs',
    description:
      'Line-by-line transparent pricing locked before execution begins. No surprise invoices or post-handover escalations.',
    spec: 'Audited Billing',
    icon: IndianRupee,
  },
  {
    number: '04',
    metric: '24/7',
    metricUnit: 'LIVE',
    tag: 'DEDICATED SITE LEAD',
    title: 'Dedicated Guardians',
    description:
      'One senior project engineer on-site from bare shell to final styling, backed by daily progress transparency.',
    spec: '150-Point Audit',
    icon: ShieldCheck,
  },
]

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function GyAdvantage({ className = '' }: { className?: string }) {
  const [activeCard, setActiveCard] = useState<number | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const isInView = useInView(sectionRef, { once: true, amount: 0.12 })
  const shouldReveal = prefersReducedMotion || isInView

  return (
    <section
      ref={sectionRef}
      id="advantage"
      className={`relative w-full py-10 sm:py-22 md:py-28 bg-[#FAF8F5] text-[#1C1917] overflow-hidden ${className}`}
      aria-label="The Advantage - Engineered for Impact"
    >
      <div id="why-gy" className="-top-24 relative" />
      <div id="why-choose-us" className="-top-24 relative" />

      <div className="relative w-full px-4 sm:px-8 lg:px-30">
        {/* Top Header Row — Title & Description Sitting Side-by-Side on the Left */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-start gap-4 sm:gap-8 lg:gap-12 mb-6 sm:mb-14 lg:mb-20">
          {/* Left: Eyebrow + Masked Line-by-Line Editorial Serif Reveal */}
          <div className="space-y-3">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: -16 }}
              animate={shouldReveal ? { opacity: 1, x: 0 } : { opacity: 0, x: -16 }}
              transition={{ duration: 0.65, ease: LUXURY_EASE }}
              className="inline-flex items-center gap-3"
            >
              <motion.span
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={shouldReveal ? { scaleX: 1 } : { scaleX: 0 }}
                transition={{ duration: 0.75, ease: LUXURY_EASE }}
                className="block w-8 h-px bg-[#B59250] origin-left"
              />
              <span className="text-[#8C6D3F] text-[10px] sm:text-xs font-mono font-semibold tracking-[0.28em] uppercase">
                The Advantage
              </span>
            </motion.div>

            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-[64px] font-serif font-light text-[#1C1917] tracking-[-0.02em] leading-[1.04]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
                  animate={shouldReveal ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
                  transition={{ duration: 0.8, delay: 0.06, ease: LUXURY_EASE }}
                  className="block will-change-transform"
                >
                  Engineered
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
                  animate={shouldReveal ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
                  transition={{ duration: 0.8, delay: 0.16, ease: LUXURY_EASE }}
                  className="block will-change-transform"
                >
                  for <span className="italic font-normal text-[#B59250]">Impact.</span>
                </motion.span>
              </span>
            </h2>
          </div>

          {/* Right: Vertical Brass Line Draws After Title, Then Description Emerges From the Line */}
          <div className="relative flex items-stretch max-w-md lg:pb-2">
            {/* Animated Vertical Brass Divider Line */}
            <motion.span
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { scaleY: 0, opacity: 0 }}
              animate={shouldReveal ? { scaleY: 1, opacity: 1 } : { scaleY: 0, opacity: 0 }}
              transition={{ duration: 0.48, delay: 0.58, ease: LUXURY_EASE }}
              className="hidden lg:block w-px bg-[#C5A880]/60 origin-top shrink-0 mr-6 will-change-transform"
            />
            {/* Masked Horizontal Reveal Emerging From the Vertical Line */}
            <div className="overflow-hidden">
              <motion.p
                initial={prefersReducedMotion ? false : { x: '-100%', opacity: 0 }}
                animate={shouldReveal ? { x: '0%', opacity: 1 } : { x: '-100%', opacity: 0 }}
                transition={{ duration: 0.75, delay: 0.74, ease: LUXURY_EASE }}
                className="text-xs sm:text-sm md:text-[15px] text-[#57534E] font-normal leading-relaxed will-change-transform"
              >
                We don&apos;t just craft interiors; we engineer bespoke residences with architectural
                precision, transparent milestones, and enduring luxury.
              </motion.p>
            </div>
          </div>
        </div>

        {/* 4 Bespoke Architectural Specification Plaques — Compact, Centered & Staggered Reveal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6 max-w-[1180px] mx-auto">
          {ADVANTAGE_CARDS.map((card, idx) => {
            const Icon = card.icon
            const isActive = activeCard === idx

            return (
              <motion.div
                key={card.number}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 32, scale: 0.98 }
                }
                animate={
                  shouldReveal
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 32, scale: 0.98 }
                }
                transition={{
                  duration: 0.72,
                  delay: prefersReducedMotion ? 0 : 0.18 + idx * 0.09,
                  ease: LUXURY_EASE,
                }}
                className="h-full"
              >
                <article
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveCard((prev) => (prev === idx ? null : idx))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setActiveCard((prev) => (prev === idx ? null : idx))
                    }
                  }}
                  className={`group relative h-full rounded-2xl p-4 sm:p-6 flex flex-col justify-between min-h-0 lg:min-h-[305px] overflow-hidden cursor-pointer touch-manipulation select-none bg-gradient-to-b from-[#F7F2EA] via-[#F4EDE3] to-[#EFE7DC] ring-1 ring-inset ring-white/75 transition-[translate,scale,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                    isActive
                      ? 'border border-[#C5A880]/85 shadow-[0_22px_48px_-14px_rgba(140,109,63,0.24)] -translate-y-1.5'
                      : 'border border-[#E5DDD1] shadow-[0_6px_24px_-10px_rgba(28,25,23,0.06)] lg:hover:border-[#C5A880]/80 lg:hover:shadow-[0_22px_48px_-14px_rgba(140,109,63,0.22)] lg:hover:-translate-y-1.5'
                  }`}
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  {/* Subtle Fluted Architectural Panelling Texture in Upper-Right Corner */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-0 right-0 w-36 h-28 transition-opacity duration-500 ${
                      isActive ? 'opacity-85' : 'opacity-45 lg:group-hover:opacity-85'
                    }`}
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, rgba(197,168,128,0.14) 0px, rgba(197,168,128,0.14) 1px, transparent 1px, transparent 10px)',
                      maskImage: 'radial-gradient(ellipse at top right, black 10%, transparent 72%)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse at top right, black 10%, transparent 72%)',
                    }}
                  />

                  {/* Warm Champagne Ambient Bloom on Hover / Tap */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? 'opacity-100' : 'opacity-0 lg:group-hover:opacity-100'
                    }`}
                    style={{
                      background:
                        'radial-gradient(circle, rgba(223,186,115,0.22) 0%, rgba(223,186,115,0) 70%)',
                    }}
                  />

                  {/* Lightweight Diagonal Pure-White Sunlit Ray Beam (Zero dark tint, zero blur) */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-12 -bottom-12 left-[6%] w-[62%] -skew-x-[28deg] transition-[translate,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'opacity-100 translate-x-5'
                        : 'opacity-85 lg:group-hover:opacity-100 lg:group-hover:translate-x-5'
                    }`}
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 18%, rgba(255,255,255,0.16) 30%, rgba(255,255,255,0.82) 52%, rgba(255,255,255,0.22) 68%, rgba(255,255,255,0.5) 80%, rgba(255,255,255,0) 100%)',
                    }}
                  />

                  {/* Diagonal Specular Sheen Sweep on Hover / Tap */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent transition-[translate,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'translate-x-[360%] opacity-100'
                        : 'translate-x-0 opacity-0 lg:group-hover:translate-x-[360%] lg:group-hover:opacity-100'
                    }`}
                  />

                  {/* Animated Top Antique-Brass Hairline Bar */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#DFBA73] via-[#B59250] to-[#DFBA73] origin-left transition-[scale,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? 'scale-x-100' : 'scale-x-0 lg:group-hover:scale-x-100'
                    }`}
                  />

                  {/* TOP BAND: Tactile Icon Medallion + Monumental Editorial Metric */}
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Double-Ringed Champagne Icon Medallion */}
                      <div
                        className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden flex items-center justify-center bg-[#FAF6EE] border transition-[scale,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? 'border-[#B59250] shadow-[0_8px_20px_-4px_rgba(181,146,80,0.38)] scale-105'
                            : 'border-[#E5DAC6] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] lg:group-hover:border-[#B59250] lg:group-hover:shadow-[0_8px_20px_-4px_rgba(181,146,80,0.36)] lg:group-hover:scale-105'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 bg-gradient-to-br from-[#DFBA73] to-[#B59250] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isActive ? 'opacity-100' : 'opacity-0 lg:group-hover:opacity-100'
                          }`}
                        />
                        <Icon
                          className={`relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[1.9] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isActive
                              ? 'text-[#1C1917]'
                              : 'text-[#8C6D3F] lg:group-hover:text-[#1C1917]'
                          }`}
                        />
                      </div>

                      {/* Pillar Index Stamp */}
                      <div className="flex flex-col">
                        <span className="text-[8.5px] font-mono uppercase tracking-[0.24em] text-[#9A7842]/80">
                          Pillar
                        </span>
                        <span
                          className={`text-sm font-serif font-medium leading-none transition-colors duration-500 ${
                            isActive ? 'text-[#8C6D3F]' : 'text-[#1C1917]/75 lg:group-hover:text-[#8C6D3F]'
                          }`}
                        >
                          {card.number}
                        </span>
                      </div>
                    </div>

                    {/* Monumental Proof Metric */}
                    <div className="text-right">
                      <div className="inline-flex items-baseline gap-0.5">
                        <span
                          className={`text-2xl sm:text-[28px] font-serif font-light tracking-tight leading-none transition-colors duration-500 ${
                            isActive ? 'text-[#8C6D3F]' : 'text-[#1C1917] lg:group-hover:text-[#8C6D3F]'
                          }`}
                        >
                          {card.metric}
                        </span>
                        <span className="text-[9px] font-mono font-bold tracking-[0.16em] text-[#B59250] uppercase">
                          {card.metricUnit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* MIDDLE & BOTTOM: Hairline Divider + Editorial Copy + Spec Footer */}
                  <div className="relative z-10 mt-4 pt-3.5 sm:mt-6 sm:pt-4 lg:mt-7 lg:pt-5 border-t border-[#E8E0D4]">
                    <span className="block text-[9px] font-mono font-semibold tracking-[0.22em] uppercase text-[#9A7842] mb-1.5">
                      {card.tag}
                    </span>

                    <h3
                      className={`text-lg sm:text-[21px] font-serif font-medium tracking-[-0.01em] leading-snug mb-1.5 transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? 'text-[#8C6D3F]'
                          : 'text-[#1C1917] lg:group-hover:text-[#8C6D3F]'
                      }`}
                    >
                      {card.title}
                    </h3>

                    <p className="text-[#57534E] text-xs sm:text-[13px] leading-relaxed">
                      {card.description}
                    </p>

                    {/* Architectural Spec Footer Rail */}
                    <div className="mt-3.5 pt-2.5 border-t border-[#EFE8DC] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#78716C]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-colors duration-500 ${
                            isActive ? 'bg-[#B59250]' : 'bg-[#D6C6AD] lg:group-hover:bg-[#B59250]'
                          }`}
                        />
                        {card.spec}
                      </span>
                    </div>
                  </div>
                </article>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
