'use client'

import React, { useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { Clock, Layers, IndianRupee, ShieldCheck, ArrowUpRight } from 'lucide-react'

interface AdvantageCard {
  number: string
  tag: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
}

const ADVANTAGE_CARDS: AdvantageCard[] = [
  {
    number: '01',
    tag: '45-DAY HANDOVER',
    title: 'Precision Execution',
    description:
      'We hand over your space well before the agreed deadline. Zero last-minute scrambles, total peace of mind.',
    icon: Clock,
  },
  {
    number: '02',
    tag: 'GERMAN CNC & BLUM',
    title: 'Engineering Aesthetics',
    description:
      'Meticulously engineered for real-world functionality, German factory joinery, and striking spatial aesthetics.',
    icon: Layers,
  },
  {
    number: '03',
    tag: 'FIXED-PRICE BOQ',
    title: 'Zero Hidden Costs',
    description:
      'Transparent, bottom-line pricing. No post-handover surprise invoices or hidden service fees. Complete milestone visibility.',
    icon: IndianRupee,
  },
  {
    number: '04',
    tag: 'DEDICATED SITE LEAD',
    title: 'Dedicated Guardians',
    description:
      'A single, reliable touchpoint. Dedicated project engineers continuously on-site from day one to final handover.',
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
        <div className="flex flex-col lg:flex-row lg:items-end justify-start gap-4 sm:gap-8 lg:gap-12 mb-6 sm:mb-14">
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

        {/* 4 Architectural Cards Grid — Compact, Centered & Staggered Reveal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 max-w-[1180px] mx-auto">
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
                  className={`group relative h-full rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-7 flex flex-col justify-between min-h-0 lg:min-h-[280px] overflow-hidden cursor-pointer touch-manipulation select-none transition-[translate,scale,box-shadow,border-color,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                    isActive
                      ? 'bg-white border border-[#C5A880]/75 shadow-[0_18px_42px_-14px_rgba(140,109,63,0.22)] -translate-y-1'
                      : 'bg-white/95 border border-[#E7E2D8] shadow-[0_4px_20px_-8px_rgba(28,25,23,0.05)] lg:hover:border-[#C5A880]/65 lg:hover:bg-white lg:hover:shadow-[0_18px_42px_-14px_rgba(140,109,63,0.18)] lg:hover:-translate-y-1'
                  }`}
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  {/* Animated Top Brass Hairline Bar */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#DFBA73] via-[#B59250] to-[#DFBA73] origin-left transition-[scale,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? 'scale-x-100' : 'scale-x-0 lg:group-hover:scale-x-100'
                    }`}
                  />

                  {/* Top Row: Icon Badge + Editorial Serif Index */}
                  <div className="flex items-center sm:items-start justify-between gap-4">
                    <div
                      className={`relative w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl overflow-hidden flex items-center justify-center bg-[#FAF6EE] border transition-[scale,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? 'border-[#B59250] shadow-[0_6px_18px_rgba(181,146,80,0.28)] scale-105'
                          : 'border-[#E7DEC9] lg:group-hover:border-[#B59250] lg:group-hover:shadow-[0_6px_18px_rgba(181,146,80,0.28)] lg:group-hover:scale-105'
                      }`}
                    >
                      {/* Smoothly crossfaded gold gradient layer (avoids abrupt bg-color -> gradient snap) */}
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

                    <span
                      className={`text-2xl sm:text-4xl font-serif font-light tracking-tight leading-none select-none transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? 'text-[#B59250]'
                          : 'text-[#DDD4C5] lg:group-hover:text-[#B59250]'
                      }`}
                    >
                      {card.number}
                    </span>
                  </div>

                  {/* Bottom Content: Micro-Tag Divider + Title + Description */}
                  <div className="mt-3.5 pt-3 sm:mt-6 sm:pt-4 lg:mt-8 lg:pt-5 border-t border-[#EFEAE1]">
                    <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2">
                      <span className="text-[9px] sm:text-[9.5px] font-mono font-semibold tracking-[0.2em] uppercase text-[#9A7842]">
                        {card.tag}
                      </span>
                      <ArrowUpRight
                        className={`w-3.5 h-3.5 transition-[translate,opacity,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? 'text-[#B59250] opacity-100 translate-x-0 translate-y-0'
                            : 'text-[#C5A880] opacity-0 -translate-x-1 translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-x-0 lg:group-hover:translate-y-0'
                        }`}
                      />
                    </div>

                    <h3
                      className={`text-base sm:text-[21px] font-serif font-medium tracking-[-0.01em] leading-snug mb-1 sm:mb-2 transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
