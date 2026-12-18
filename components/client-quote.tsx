'use client'

import React, { useRef } from 'react'
import { motion, useScroll, useTransform, useReducedMotion, MotionValue } from 'framer-motion'

interface WordToken {
  text: string
  highlight?: boolean
}

const MANIFESTO_SEGMENTS: { text: string; highlight?: boolean }[] = [
  { text: 'At' },
  { text: 'Green & Young,', highlight: true },
  { text: 'luxury is engineered down to the last millimeter. For over' },
  { text: '7 years,', highlight: true },
  { text: 'we have transformed bare-shell residences across Noida & Delhi NCR into timeless sanctuaries — uniting' },
  { text: 'German modular precision,', highlight: true },
  { text: 'Italian stone craftsmanship,', highlight: true },
  { text: 'and a guaranteed' },
  { text: '45-day handover', highlight: true },
  { text: 'backed by our' },
  { text: '10-year warranty.', highlight: true },
]

// Flatten into individual word tokens while preserving highlight flag
const WORD_TOKENS: WordToken[] = MANIFESTO_SEGMENTS.flatMap((seg) =>
  seg.text.split(' ').map((word) => ({
    text: word,
    highlight: seg.highlight,
  }))
)

const BRAND_HALLMARKS = [
  { label: '500+ Residences', sub: 'Delivered Across NCR' },
  { label: 'German Precision', sub: 'Blum & Hettich Hardware' },
  { label: '45-Day Handover', sub: 'Guaranteed Timeline' },
  { label: '10-Year Warranty', sub: 'Zero-Compromise Backing' },
]

function ScrollWord({
  word,
  highlight,
  progress,
  range,
  reducedMotion,
}: {
  word: string
  highlight?: boolean
  progress: MotionValue<number>
  range: [number, number]
  reducedMotion: boolean
}) {
  const opacity = useTransform(progress, range, [0.14, 1])

  return (
    <motion.span
      style={{ opacity: reducedMotion ? 1 : opacity }}
      className={`inline-block mr-[0.28em] will-change-[opacity] ${
        highlight ? 'text-[#8C6D3F] italic font-semibold' : 'text-[#1C1917]'
      }`}
    >
      {word}
    </motion.span>
  )
}

function HallmarkItem({
  label,
  sub,
  index,
  progress,
  reducedMotion,
}: {
  label: string
  sub: string
  index: number
  progress: MotionValue<number>
  reducedMotion: boolean
}) {
  const start = 0.64 + index * 0.06
  const end = Math.min(0.95, start + 0.14)
  const opacity = useTransform(progress, [start, end], [0, 1])
  const y = useTransform(progress, [start, end], [16, 0])

  return (
    <motion.div
      style={reducedMotion ? undefined : { opacity, y }}
      className="flex flex-col items-center text-center px-3 sm:px-4 will-change-transform"
    >
      <span className="text-xs sm:text-sm font-serif font-bold text-[#1C1917] tracking-tight">
        {label}
      </span>
      <span className="mt-0.5 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C6D3F]/85">
        {sub}
      </span>
    </motion.div>
  )
}

export function ClientQuote() {
  const sectionRef = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion() ?? false

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.65', 'end 0.42'],
  })

  // Eyebrow reveal at very start of scroll pass
  const eyebrowOpacity = useTransform(scrollYProgress, [0, 0.14], [0.25, 1])
  const eyebrowY = useTransform(scrollYProgress, [0, 0.14], [10, 0])

  // Vertical golden connecting thread drawing downward into Wall of Fame
  const threadPathLength = useTransform(scrollYProgress, [0.76, 0.99], [0, 1])
  const sparkY = useTransform(scrollYProgress, [0.76, 0.99], [0, 88])
  const sparkOpacity = useTransform(scrollYProgress, [0.76, 0.82, 0.96, 1], [0, 1, 1, 0])

  const totalWords = WORD_TOKENS.length
  // Map all words across [0.05, 0.72] of scrollYProgress so hallmarks & thread follow cleanly
  const wordSpanStart = 0.05
  const wordSpanEnd = 0.72
  const wordStep = (wordSpanEnd - wordSpanStart) / totalWords

  return (
    <section
      ref={sectionRef}
      aria-label="The Green & Young Philosophy"
      className="relative min-h-[62vh] flex flex-col justify-center pt-28 sm:pt-36 md:pt-44 pb-0 px-4 sm:px-6 lg:px-8 bg-[#FAF8F5] overflow-hidden select-none"
    >
      {/* Subtle Ambient Warm Alabaster Glow */}
      <div
        className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 w-[640px] h-[280px] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(197,168,128,0.12) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="max-w-4xl mx-auto text-center relative z-10">
        {/* Eyebrow */}
        <motion.div
          style={reducedMotion ? undefined : { opacity: eyebrowOpacity, y: eyebrowY }}
          className="inline-flex items-center gap-2.5 mb-6 sm:mb-8"
        >
          <span className="h-px w-6 sm:w-8 bg-[#C5A880]/70" />
          <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.28em] text-[#8C6D3F] font-semibold">
            The Green &amp; Young Philosophy
          </span>
          <span className="h-px w-6 sm:w-8 bg-[#C5A880]/70" />
        </motion.div>

        {/* Scroll-Linked Word-by-Word Brand Manifesto */}
        <p className="text-xl sm:text-2xl md:text-3xl lg:text-[34px] font-serif font-normal leading-[1.48] sm:leading-[1.44] tracking-tight">
          {WORD_TOKENS.map((token, idx) => {
            const start = wordSpanStart + idx * wordStep
            const end = Math.min(wordSpanEnd, start + wordStep * 2.4)
            return (
              <ScrollWord
                key={`${token.text}-${idx}`}
                word={token.text}
                highlight={token.highlight}
                progress={scrollYProgress}
                range={[start, end]}
                reducedMotion={reducedMotion}
              />
            )
          })}
        </p>

        {/* Sequenced Brand Qualities / Hallmarks */}
        <div className="mt-10 sm:mt-12 grid grid-cols-2 md:grid-cols-4 gap-y-5 gap-x-2 sm:gap-x-4 max-w-3xl mx-auto pt-7 border-t border-[#E7E3DC]">
          {BRAND_HALLMARKS.map((item, idx) => (
            <HallmarkItem
              key={item.label}
              label={item.label}
              sub={item.sub}
              index={idx}
              progress={scrollYProgress}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>

        {/* Continuous Vertical Golden Energy Conduit Flowing Seamlessly into Wall of Fame Domes */}
        <div
          className="mt-8 sm:mt-10 flex justify-center pointer-events-none"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 96"
            className="w-6 h-24 sm:h-28 overflow-visible block"
            fill="none"
          >
            <defs>
              <linearGradient id="brandToFameThread" x1="12" y1="0" x2="12" y2="96" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#C5A880" stopOpacity="0.25" />
                <stop offset="55%" stopColor="#DFBA73" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFF5D6" stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Faint guide line */}
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="96"
              stroke="#C5A880"
              strokeWidth="0.75"
              strokeDasharray="2 4"
              strokeOpacity="0.35"
            />

            {/* Scroll-drawn solid brass energy conduit */}
            <motion.path
              d="M 12 0 L 12 96"
              stroke="url(#brandToFameThread)"
              strokeWidth="1.8"
              strokeLinecap="round"
              style={{
                pathLength: reducedMotion ? 1 : threadPathLength,
                filter: 'drop-shadow(0 0 5px rgba(223,186,115,0.65))',
              }}
            />

            {/* Glowing lead spark descending into Wall of Fame apex */}
            {!reducedMotion && (
              <motion.circle
                cx="12"
                cy={sparkY}
                r="3.4"
                fill="#FFF5D6"
                style={{
                  opacity: sparkOpacity,
                  filter: 'drop-shadow(0 0 7px rgba(223,186,115,0.95))',
                }}
              />
            )}
          </svg>
        </div>
      </div>
    </section>
  )
}
