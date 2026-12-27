'use client'

import React, { memo, useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useReducedMotion,
  type MotionValue,
} from 'framer-motion'
import { Award, Star, ShieldCheck, Sparkles, X, ArrowRight } from 'lucide-react'

export interface AwardItem {
  id: string
  awardName: string
  presenterName: string
  presenterRole: string
  category: string
  conclave: string
  description: string
  image: string
  side: 'left' | 'right'
  aspectClass: string
  widthClass: string
  offsetClass: string
  spacingClass: string
}

export const AWARDS_DATA: AwardItem[] = [
  {
    id: 'police-commissioner',
    awardName: 'Dainik Jagran Gaurav Ratan',
    presenterName: 'IPS Laxmi Singh & MLA Pankaj Singh',
    presenterRole: 'Police Commissioner & Member of Legislative Assembly',
    category: 'STATE & MEDIA HONOR',
    conclave: 'Dainik Jagran Leadership Conclave',
    description:
      'Presented by Gautam Buddha Nagar Police Commissioner Laxmi Singh and MLA Pankaj Singh for exemplary integrity, execution speed, and quality in complete luxury interiors.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385108/green-and-young/awards/award-01.jpg',
    side: 'left',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[24vw] lg:max-w-[350px]',
    offsetClass: 'lg:ml-[4%]',
    spacingClass: '',
  },
  {
    id: 'suniel-shetty',
    awardName: 'Radio City Business Titans',
    presenterName: 'Suniel Shetty',
    presenterRole: 'Bollywood Icon & Serial Entrepreneur',
    category: 'INDUSTRY TITANS',
    conclave: 'Business Titans Dubai Conclave',
    description:
      'Awarded at the prestigious Business Titans Dubai Conclave for groundbreaking luxury home transformations and superior complete home execution.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385108/green-and-young/awards/award-02.jpg',
    side: 'right',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[22vw] lg:max-w-[320px]',
    offsetClass: 'lg:mr-[5%]',
    spacingClass: 'mt-16 sm:mt-20 lg:mt-6',
  },
  {
    id: 'chitrangda-singh',
    awardName: 'Best Luxury Interior Designers',
    presenterName: 'Chitrangda Singh',
    presenterRole: 'Celebrated Bollywood Actress',
    category: 'BEST LUXURY DESIGNERS',
    conclave: 'National Design Conclave',
    description:
      'Won the award for "Best Luxury Interior Designers", celebrating visionary design aesthetics and architectural excellence.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385109/green-and-young/awards/award-07.png',
    side: 'left',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[25vw] lg:max-w-[365px]',
    offsetClass: 'lg:ml-[5.5%]',
    spacingClass: 'mt-20 sm:mt-28 lg:mt-20',
  },
  {
    id: 'gulshan-grover',
    awardName: 'High-Rise Heroes Architecture',
    presenterName: 'Gulshan Grover & Sunil Pal',
    presenterRole: 'Cinema Icons & Renowned Entertainers',
    category: 'HIGH-RISE EXCELLENCE',
    conclave: 'Apartment Times Annual Gala',
    description:
      'Awarded by Apartment Times for architectural finesse and flawless interior execution across high-rise luxury apartment residences.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385108/green-and-young/awards/award-03.jpg',
    side: 'right',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[27vw] lg:max-w-[400px]',
    offsetClass: 'lg:mr-[3.5%]',
    spacingClass: 'mt-20 sm:mt-28 lg:mt-16',
  },
  {
    id: 'padmini-kolhapure',
    awardName: 'Brand Brilliance Honor',
    presenterName: 'Ms. Padmini Kolhapure',
    presenterRole: 'Legendary Indian Cinema Actress',
    category: 'LUXURY INTERIORS',
    conclave: 'Harmony Conclave & Awards',
    description:
      'Honored at the Apartment Times Harmony Conclave for enduring luxury craftsmanship, fine materials, and unmatched client satisfaction.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385109/green-and-young/awards/award-08.png',
    side: 'left',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[23vw] lg:max-w-[335px]',
    offsetClass: 'lg:ml-[6.5%]',
    spacingClass: 'mt-20 sm:mt-28 lg:mt-20',
  },
  {
    id: 'vidit-gujrathi',
    awardName: 'Strategic Excellence Recognition',
    presenterName: 'GM Vidit Gujrathi',
    presenterRole: 'International Chess Grandmaster',
    category: 'MASTER’S RECOGNITION',
    conclave: 'Excellence Leadership Summit',
    description:
      'Awarded by Chess Grandmaster Vidit Gujrathi for precision planning, zero-defect engineering, and on-time turnarounds in modern luxury interiors.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385108/green-and-young/awards/award-06.png',
    side: 'right',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[25vw] lg:max-w-[365px]',
    offsetClass: 'lg:mr-[4.5%]',
    spacingClass: 'mt-20 sm:mt-28 lg:mt-20',
  },
  {
    id: 'sunil-gupta',
    awardName: 'Brand Brilliance Conclave',
    presenterName: 'Dr. Sunil Gupta',
    presenterRole: 'Founder, KDSG Super-Speciality Hospital',
    category: 'HARMONY CONCLAVE',
    conclave: 'Harmony Estate & AOA Conclave',
    description:
      'Presented at the Harmony Estate & AOA Conclave in recognition of elite commercial precision and premium living standards.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385108/green-and-young/awards/award-04.jpg',
    side: 'left',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[26vw] lg:max-w-[385px]',
    offsetClass: 'lg:ml-[4%]',
    spacingClass: 'mt-20 sm:mt-28 lg:mt-16',
  },
  {
    id: 'mla-tejpal-nagar',
    awardName: 'High-Rise Civic Distinction',
    presenterName: 'Shri Tejpal Nagar (MLA)',
    presenterRole: 'MLA, Dadri Constituency',
    category: 'CIVIC & DESIGN DISTINCTION',
    conclave: 'NCR Civic & Infrastructure Forum',
    description:
      'Awarded for setting new benchmarks in premium residential interiors and transforming NCR homes into modern architectural marvels.',
    image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385108/green-and-young/awards/award-05.jpg',
    side: 'right',
    aspectClass: 'aspect-[3/2]',
    widthClass: 'lg:w-[23vw] lg:max-w-[335px]',
    offsetClass: 'lg:mr-[5.5%]',
    spacingClass: 'mt-20 sm:mt-28 lg:mt-16',
  },
]

const LAUREL_LEAVES = [
  { d: 'M 56 128 C 46 126, 39 119, 36 111 C 46 112, 53 119, 56 128 Z', delay: 0.14 },
  { d: 'M 42 112 C 30 110, 21 101, 18 92 C 29 93, 38 102, 42 112 Z', delay: 0.2 },
  { d: 'M 32 92 C 19 88, 12 78, 11 68 C 22 71, 29 81, 32 92 Z', delay: 0.26 },
  { d: 'M 26 70 C 14 63, 10 52, 11 42 C 21 47, 26 58, 26 70 Z', delay: 0.32 },
  { d: 'M 27 48 C 18 39, 17 28, 21 19 C 29 26, 30 37, 27 48 Z', delay: 0.38 },
  { d: 'M 35 28 C 31 18, 34 9, 41 4 C 45 12, 42 22, 35 28 Z', delay: 0.44 },
  { d: 'M 48 118 C 52 108, 59 102, 68 101 C 64 110, 57 116, 48 118 Z', delay: 0.18 },
  { d: 'M 36 96 C 40 85, 48 79, 57 79 C 52 88, 45 94, 36 96 Z', delay: 0.24 },
  { d: 'M 30 73 C 35 63, 43 58, 52 59 C 47 67, 39 72, 30 73 Z', delay: 0.3 },
  { d: 'M 30 50 C 37 41, 45 38, 54 40 C 48 47, 40 50, 30 50 Z', delay: 0.36 },
]

/** Animated botanical laurel branch SVG that draws itself in when section enters view (memoized + unique gradient IDs) */
const LaurelBranchSVG = memo(function LaurelBranchSVG({
  side,
  revealed,
}: {
  side: 'left' | 'right'
  revealed: boolean
}) {
  const goldId = `laurelGold-${side}`
  const fillId = `laurelFill-${side}`

  return (
    <svg
      viewBox="0 0 90 150"
      fill="none"
      className={`w-8 h-14 sm:w-12 sm:h-22 md:w-16 md:h-28 shrink-0 pointer-events-none select-none ${side === 'right' ? '-scale-x-100' : ''
        }`}
      aria-hidden="true"
    >
      <motion.path
        d="M 68 138 C 36 116, 20 82, 26 42 C 29 24, 38 14, 52 8"
        stroke={`url(#${goldId})`}
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={revealed ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
      />

      {LAUREL_LEAVES.map((leaf, idx) => (
        <motion.path
          key={idx}
          d={leaf.d}
          fill={`url(#${fillId})`}
          stroke="#B59250"
          strokeWidth="0.75"
          initial={{ scale: 0, opacity: 0 }}
          animate={revealed ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
          transition={{
            duration: 0.36,
            delay: leaf.delay,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ transformOrigin: 'center' }}
        />
      ))}

      <defs>
        <linearGradient id={goldId} x1="0" y1="0" x2="90" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DFBA73" />
          <stop offset="50%" stopColor="#A68247" />
          <stop offset="100%" stopColor="#C5A880" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={fillId} x1="0" y1="0" x2="90" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DFBA73" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8C6D3F" stopOpacity="0.18" />
        </linearGradient>
      </defs>
    </svg>
  )
})

/** Bespoke Luxury Horology-Inspired Architectural Crest Medallion (Counter-rotating rings + sculpted gold chalice) */
const HallOfFameCrestSVG = memo(function HallOfFameCrestSVG({ revealed }: { revealed: boolean }) {
  return (
    <motion.div
      initial={{ scale: 0.82, opacity: 0 }}
      animate={revealed ? { scale: 1, opacity: 1 } : { scale: 0.82, opacity: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="relative inline-flex items-center justify-center w-18 h-18 sm:w-20 sm:h-20 mb-3.5"
      aria-hidden="true"
    >
      <svg viewBox="0 0 110 110" className="w-full h-full overflow-visible" fill="none">
        <defs>
          <linearGradient id="chaliceGold" x1="36" y1="26" x2="74" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5DEAA" />
            <stop offset="48%" stopColor="#C5A880" />
            <stop offset="100%" stopColor="#7A5B2B" />
          </linearGradient>
          <linearGradient id="sealRingGold" x1="10" y1="10" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DFBA73" />
            <stop offset="50%" stopColor="#8C6D3F" />
            <stop offset="100%" stopColor="#DFBA73" />
          </linearGradient>
          <radialGradient id="sealInnerGlow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#FAF6EF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#EFE6D8" stopOpacity="0.7" />
          </radialGradient>
        </defs>

        {/* 1. Outer Clockwise Orbital Watchmaker Ring with 12 Fine Ticks + 4 Cardinal Diamonds */}
        <g className="fame-crest-spin" style={{ transformOrigin: '55px 55px' }}>
          <circle
            cx="55"
            cy="55"
            r="50"
            stroke="url(#sealRingGold)"
            strokeWidth="0.85"
            strokeOpacity="0.65"
          />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="55"
              y1="5"
              x2="55"
              y2={deg % 90 === 0 ? '10.5' : '8'}
              stroke="#8C6D3F"
              strokeWidth={deg % 90 === 0 ? '1.1' : '0.65'}
              strokeOpacity={deg % 90 === 0 ? '0.85' : '0.45'}
              transform={`rotate(${deg} 55 55)`}
            />
          ))}
          {[0, 90, 180, 270].map((deg) => (
            <rect
              key={`d-${deg}`}
              x="53.5"
              y="3.5"
              width="3"
              height="3"
              fill="#8C6D3F"
              transform={`rotate(${deg} 55 55) rotate(45 55 5)`}
            />
          ))}
        </g>

        {/* 2. Inner Counter-Rotating Fine Guilloché Ring */}
        <g className="fame-crest-spin-reverse" style={{ transformOrigin: '55px 55px' }}>
          <circle
            cx="55"
            cy="55"
            r="41.5"
            stroke="#C5A880"
            strokeWidth="0.9"
            strokeDasharray="2 4.5"
            strokeOpacity="0.75"
          />
        </g>

        {/* 3. Sculpted Matte Alabaster Medallion Core */}
        <motion.circle
          cx="55"
          cy="55"
          r="35"
          fill="url(#sealInnerGlow)"
          stroke="url(#sealRingGold)"
          strokeWidth="1.1"
          initial={{ pathLength: 0 }}
          animate={revealed ? { pathLength: 1 } : { pathLength: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* 4. Bespoke Fine-Line Golden Architectural Chalice */}
        <motion.g
          initial={{ scale: 0.72, opacity: 0 }}
          animate={revealed ? { scale: 1, opacity: 1 } : { scale: 0.72, opacity: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: '55px 55px' }}
        >
          {/* Floating Crown Star Above Chalice */}
          <path
            d="M 55 27 L 56.6 31.4 L 61 33 L 56.6 34.6 L 55 39 L 53.4 34.6 L 49 33 L 53.4 31.4 Z"
            fill="url(#chaliceGold)"
            className="fame-star-pulse"
            style={{ transformOrigin: '55px 33px' }}
          />
          {/* Left & Right Sculpted Handles */}
          <path
            d="M 44 44 C 37 44, 36 53, 43 56"
            stroke="#8C6D3F"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M 66 44 C 73 44, 74 53, 67 56"
            stroke="#8C6D3F"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {/* Tapered Golden Chalice Cup */}
          <path
            d="M 43 42 L 67 42 L 64.5 55 C 63.5 60.5, 59.5 63.5, 55 63.5 C 50.5 63.5, 46.5 60.5, 45.5 55 Z"
            fill="url(#chaliceGold)"
            stroke="#7A5B2B"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Subtle Specular Vertical Highlight Inside Cup */}
          <path
            d="M 48.5 45 L 49.5 55.5"
            stroke="#FFFBF0"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          {/* Slender Stem & Architectural Stepped Plinth */}
          <line x1="55" y1="63.5" x2="55" y2="73" stroke="#7A5B2B" strokeWidth="1.6" />
          <path
            d="M 47 73 L 63 73 M 44 76.5 L 66 76.5"
            stroke="#7A5B2B"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </motion.g>
      </svg>
    </motion.div>
  )
})

const SCROLL_PHRASES = AWARDS_DATA.map((award) => award.awardName)

/** Isolated Bottom-Left Scroll Phrase Switcher (Prevents mid-scroll re-renders of the entire WallOfFame tree) */
const PinnedScrollPhrase = memo(function PinnedScrollPhrase({
  pinnedProgress,
  reducedMotion,
}: {
  pinnedProgress: MotionValue<number>
  reducedMotion: boolean
}) {
  const [phraseVisible, setPhraseVisible] = useState(false)
  const [phraseIdx, setPhraseIdx] = useState(0)
  const phraseIdxRef = useRef(0)
  const phraseVisibleRef = useRef(false)

  useEffect(() => {
    if (reducedMotion) {
      setPhraseVisible(true)
      return
    }
    const unsub = pinnedProgress.on('change', (v) => {
      if (v >= 0.06 && !phraseVisibleRef.current) {
        phraseVisibleRef.current = true
        setPhraseVisible(true)
      } else if (v <= 0.01 && phraseVisibleRef.current) {
        phraseVisibleRef.current = false
        setPhraseVisible(false)
      }

      const clamped = Math.max(0, Math.min(0.999, v))
      const nextIdx = Math.floor(clamped * SCROLL_PHRASES.length)
      if (nextIdx !== phraseIdxRef.current) {
        phraseIdxRef.current = nextIdx
        setPhraseIdx(nextIdx)
      }
    })
    return () => unsub()
  }, [pinnedProgress, reducedMotion])

  return (
    <motion.div
      initial={false}
      animate={{
        opacity: reducedMotion || phraseVisible ? 1 : 0,
        y: reducedMotion || phraseVisible ? 0 : 12,
      }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none hidden lg:block absolute bottom-60 left-30 z-20 will-change-[opacity,transform]"
    >
      <div className="flex items-center gap-3">
        <span
          className="w-[1.5px] h-8 bg-gradient-to-b from-[#DFBA73] via-[#8C6D3F] to-transparent shrink-0"
          aria-hidden="true"
        />
        <div className="flex flex-col">
          <span className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#8C6D3F] font-semibold tabular-nums leading-none mb-1">
            {String(phraseIdx + 1).padStart(2, '0')} / {String(SCROLL_PHRASES.length).padStart(2, '0')}
          </span>
          <div className="relative h-5 sm:h-6 overflow-hidden flex items-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={phraseIdx}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="block whitespace-nowrap text-sm sm:text-base font-serif italic text-[#1C1917] tracking-wide"
              >
                {SCROLL_PHRASES[phraseIdx]}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  )
})

/** Zero-overhead native-scroll Award Frame (Memoized + async decode for locked 120 FPS) */
const AwardCard = memo(function AwardCard({
  item,
  idx,
  onSelect,
}: {
  item: AwardItem
  idx: number
  onSelect: (item: AwardItem) => void
}) {
  return (
    <div
      className={`shrink-0 w-[82vw] max-w-[340px] sm:w-[62vw] sm:max-w-[440px] snap-center lg:shrink lg:w-full lg:max-w-none lg:snap-none lg:flex ${
        item.side === 'left' ? 'lg:justify-start' : 'lg:justify-end'
      } ${idx === 0 ? '' : 'lg:mt-20'}`}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={`group pointer-events-auto text-left cursor-pointer focus:outline-none w-full ${item.widthClass} ${item.offsetClass}`}
        aria-label={`View award details: ${item.awardName} presented by ${item.presenterName}`}
      >
        {/* Sharp, Shadowless Fine-Art Print Frame */}
        <div
          className={`relative w-full ${item.aspectClass} overflow-hidden bg-[#EAE3DA]`}
          style={{ contain: 'layout paint' }}
        >
          <Image
            src={item.image}
            alt={`${item.awardName} — Presented by ${item.presenterName}`}
            fill
            sizes="(max-width: 640px) 260px, (max-width: 1280px) 320px, 380px"
            quality={75}
            decoding="async"
            loading={idx < 2 ? 'eager' : 'lazy'}
            className="object-cover object-[center_10%] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>

        {/* Whisper-Quiet Single-Line Parisian Caption + Arrow */}
        <div className="mt-2 flex items-center justify-between gap-2 sm:gap-3">
          <p className="text-[9.5px] sm:text-[10px] font-sans uppercase tracking-[0.08em] sm:tracking-[0.12em] text-[#57534E] group-hover:text-[#1C1917] transition-colors truncate">
            {item.awardName} <span className="mx-1">&amp;</span> {item.presenterName}
          </p>
          <ArrowRight className="w-3 h-3 shrink-0 text-[#57534E] group-hover:text-[#1C1917] transition-transform duration-300 group-hover:translate-x-1" />
        </div>
      </button>
    </div>
  )
})

export function WallOfFame() {
  const [textEntered, setTextEntered] = useState(false)
  const [selectedAward, setSelectedAward] = useState<AwardItem | null>(null)
  const [activeMobileKey, setActiveMobileKey] = useState<string | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const awardCountRef = useRef<HTMLSpanElement>(null)
  const reducedMotion = useReducedMotion() ?? false
  const duplicatedAwards = React.useMemo(() => [...AWARDS_DATA, ...AWARDS_DATA], [])

  // Phase 1 (Approach): Vertical golden conduit from Brand Manifesto charges all 3 concentric domes
  const { scrollYProgress: approachProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.92', 'start 0.05'],
  })

  // Phase 2 (Pinned Runway): Dome pins first -> expands outward & disappears while Wall of Fame rises on top & pins -> awards flow past
  const { scrollYProgress: pinnedProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })

  const spineLength = useTransform(approachProgress, [0, 0.32], [0, 1])
  const outerDomeLength = useTransform(approachProgress, [0.06, 0.54], [0, 1])
  const midDomeLength = useTransform(approachProgress, [0.18, 0.7], [0, 1])
  const innerDomeLength = useTransform(approachProgress, [0.3, 0.84], [0, 1])
  const horizonRailLength = useTransform(approachProgress, [0.45, 0.96], [0, 1])
  const outerNodeOpacity = useTransform(approachProgress, [0.02, 0.14], [0, 1])
  const midNodeOpacity = useTransform(approachProgress, [0.14, 0.28], [0, 1])
  const innerNodeOpacity = useTransform(approachProgress, [0.26, 0.4], [0, 1])
  const energyGlowOpacity = useTransform(approachProgress, [0.05, 0.5, 1], [0.2, 0.95, 1])

  // While pinned: Dome expands gently outward & dissolves [0.0 -> 0.14], then culls GPU texture
  const domeCanvasScale = useTransform(pinnedProgress, [0, 0.14], [1, 1.45])
  const domeCanvasOpacity = useTransform(pinnedProgress, [0.02, 0.13], [1, 0])
  const domeCanvasVisibility = useTransform(pinnedProgress, (v) =>
    v >= 0.14 ? 'hidden' : 'visible'
  )

  // Wall of Fame text stays 100% full-opacity visible from start to end (gentle rise & scale settle only)
  const titleY = useTransform(approachProgress, [0.45, 0.95], [22, 0])
  const titleScale = useTransform(approachProgress, [0.45, 0.95], [0.96, 1])

  // Scroll-linked Right-to-Left Kinetic Background Typography (Enters cleanly from right edge after first 2 cards)
  const kineticOpacity = useTransform(pinnedProgress, [0.16, 0.24], [0, 1])
  const kineticPrimaryX = useTransform(pinnedProgress, [0.16, 1], ['100vw', '-120%'])

  // Single unified slow-speed background depth transform + pure scroll-driven fade (0 React state!)
  const slowDepthY = useTransform(pinnedProgress, [0, 1], [80, -80])
  const slowDepthOpacity = useTransform(pinnedProgress, [0.05, 0.12], [0, 1])

  // Pause infinite CSS animations whenever Wall of Fame is offscreen (0 React re-renders)
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        el.dataset.active = entry.isIntersecting ? 'true' : 'false'
      },
      { rootMargin: '120px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Trigger laurel self-drawing & count-up right as Wall of Fame pins into view
  useEffect(() => {
    if (reducedMotion) {
      setTextEntered(true)
      if (awardCountRef.current) awardCountRef.current.textContent = '8'
      return
    }
    const unsub = approachProgress.on('change', (v) => {
      if (v >= 0.78 && !textEntered) {
        setTextEntered(true)
      }
    })
    return () => unsub()
  }, [approachProgress, textEntered, reducedMotion])

  // Animated count-up 0 -> 8 directly via DOM ref (0 React re-renders during entry!)
  useEffect(() => {
    if (!textEntered || reducedMotion) return
    let current = 0
    const target = 8
    const timer = setInterval(() => {
      current += 1
      if (awardCountRef.current) {
        awardCountRef.current.textContent = String(current)
      }
      if (current >= target) clearInterval(timer)
    }, 55)
    return () => clearInterval(timer)
  }, [textEntered, reducedMotion])

  // Close lightbox on Escape key
  useEffect(() => {
    if (!selectedAward) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedAward(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedAward])

  return (
    <section
      ref={sectionRef}
      id="achievements"
      data-active="false"
      className="relative w-full bg-[#FAF8F5] select-none"
      aria-label="Wall of Fame - Awards and Recognitions"
    >
      <div id="wall-of-fame" className="-top-24 relative" />

      <style>{`
        @keyframes fameCrestSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fameCrestSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes fameStarPulse {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.18); opacity: 1; }
        }
        @keyframes fameGoldShimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .fame-crest-spin {
          animation: fameCrestSpin 36s linear infinite;
        }
        .fame-crest-spin-reverse {
          animation: fameCrestSpinReverse 24s linear infinite;
        }
        .fame-star-pulse {
          animation: fameStarPulse 3.6s ease-in-out infinite;
        }
        .fame-shimmer-text {
          background: linear-gradient(
            110deg,
            #8C6D3F 22%,
            #DFBA73 46%,
            #F6E2B3 50%,
            #DFBA73 54%,
            #8C6D3F 78%
          );
          background-size: 220% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: fameGoldShimmer 11s ease-in-out infinite;
        }
        @keyframes fameMobileMarqueeLTR {
          0% {
            transform: translate3d(-50%, 0, 0);
          }
          100% {
            transform: translate3d(0, 0, 0);
          }
        }
        .fame-mobile-marquee {
          display: flex;
          width: max-content;
          animation: fameMobileMarqueeLTR 42s linear infinite;
          will-change: transform;
          transform: translate3d(-50%, 0, 0);
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .fame-mobile-marquee:hover,
        .fame-mobile-marquee:active,
        .fame-mobile-marquee[data-paused="true"] {
          animation-play-state: paused;
        }
        .fame-mobile-card {
          contain: layout paint;
          transform: translateZ(0);
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        #achievements[data-active="false"] .fame-crest-spin,
        #achievements[data-active="false"] .fame-crest-spin-reverse,
        #achievements[data-active="false"] .fame-star-pulse,
        #achievements[data-active="false"] .fame-shimmer-text,
        #achievements[data-active="false"] .fame-mobile-marquee {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .fame-crest-spin,
          .fame-crest-spin-reverse,
          .fame-star-pulse,
          .fame-shimmer-text,
          .fame-mobile-marquee {
            animation: none;
            transform: none;
          }
        }
      `}</style>

      {/* =================================================================== */}
      {/* PINNED BACKGROUND LAYER (z-0: Behind both award photos & center text) */}
      {/* =================================================================== */}
      <div className="hidden lg:block pointer-events-none absolute inset-0 z-0">
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center justify-center">
          {/* Scroll-Linked Concentric Energy Dome Network SVG (Anchored flush at top-0 — ZERO gap from ClientQuote line!) */}
          <motion.svg
            style={{
              opacity: reducedMotion ? 0 : domeCanvasOpacity,
              scale: reducedMotion ? 1 : domeCanvasScale,
              visibility: reducedMotion ? 'hidden' : domeCanvasVisibility,
              transformOrigin: '50% 42%',
            }}
            className="hidden lg:block pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[960px] h-[540px] max-w-none will-change-[opacity,transform]"
            viewBox="0 0 960 520"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="domeEnergyGold" x1="480" y1="0" x2="480" y2="480" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF5D6" stopOpacity="1" />
                <stop offset="38%" stopColor="#DFBA73" stopOpacity="0.95" />
                <stop offset="78%" stopColor="#C5A880" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#8C6D3F" stopOpacity="0.1" />
              </linearGradient>
              <linearGradient id="domeEnergyMid" x1="480" y1="70" x2="480" y2="480" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF5D6" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#DFBA73" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#C5A880" stopOpacity="0.12" />
              </linearGradient>
              <linearGradient id="horizonEnergyLeft" x1="480" y1="290" x2="60" y2="290" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#DFBA73" stopOpacity="0.85" />
                <stop offset="65%" stopColor="#C5A880" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#C5A880" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="horizonEnergyRight" x1="480" y1="290" x2="900" y2="290" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#DFBA73" stopOpacity="0.85" />
                <stop offset="65%" stopColor="#C5A880" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#C5A880" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Static Etched Blueprint Guides */}
            <g opacity="0.22">
              <path d="M 200 490 L 200 290 A 280 280 0 0 1 760 290 L 760 490" stroke="#C5A880" strokeWidth="0.75" strokeDasharray="3 6" />
              <path d="M 270 490 L 270 290 A 210 210 0 0 1 690 290 L 690 490" stroke="#C5A880" strokeWidth="0.7" />
              <path d="M 340 490 L 340 290 A 140 140 0 0 1 620 290 L 620 490" stroke="#C5A880" strokeWidth="0.65" strokeDasharray="2 6" />
              <line x1="60" y1="290" x2="900" y2="290" stroke="#C5A880" strokeWidth="0.55" strokeOpacity="0.4" />
              <line x1="480" y1="0" x2="480" y2="470" stroke="#C5A880" strokeWidth="0.55" strokeOpacity="0.3" />
            </g>

            {/* Scroll-Linked Golden Energy Distribution (Zero SVG drop-shadow filter for locked 120 FPS) */}
            <motion.g
              style={{
                opacity: reducedMotion ? 0.65 : energyGlowOpacity,
              }}
            >
              <motion.path
                d="M 480 0 L 480 150"
                stroke="url(#domeEnergyGold)"
                strokeWidth="1.8"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : spineLength }}
              />
              <motion.path
                d="M 480 10 A 280 280 0 0 0 200 290 L 200 470"
                stroke="url(#domeEnergyGold)"
                strokeWidth="1.5"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : outerDomeLength }}
              />
              <motion.path
                d="M 480 10 A 280 280 0 0 1 760 290 L 760 470"
                stroke="url(#domeEnergyGold)"
                strokeWidth="1.5"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : outerDomeLength }}
              />
              <motion.path
                d="M 480 80 A 210 210 0 0 0 270 290 L 270 460"
                stroke="url(#domeEnergyMid)"
                strokeWidth="1.4"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : midDomeLength }}
              />
              <motion.path
                d="M 480 80 A 210 210 0 0 1 690 290 L 690 460"
                stroke="url(#domeEnergyMid)"
                strokeWidth="1.4"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : midDomeLength }}
              />
              <motion.path
                d="M 480 150 A 140 140 0 0 0 340 290 L 340 440"
                stroke="url(#domeEnergyMid)"
                strokeWidth="1.3"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : innerDomeLength }}
              />
              <motion.path
                d="M 480 150 A 140 140 0 0 1 620 290 L 620 440"
                stroke="url(#domeEnergyMid)"
                strokeWidth="1.3"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : innerDomeLength }}
              />
              <motion.path
                d="M 340 290 L 60 290"
                stroke="url(#horizonEnergyLeft)"
                strokeWidth="1.15"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : horizonRailLength }}
              />
              <motion.path
                d="M 620 290 L 900 290"
                stroke="url(#horizonEnergyRight)"
                strokeWidth="1.15"
                strokeLinecap="round"
                style={{ pathLength: reducedMotion ? 1 : horizonRailLength }}
              />
              <motion.circle cx="480" cy="10" r="3" fill="#FFF5D6" stroke="#DFBA73" strokeWidth="1" style={{ opacity: reducedMotion ? 1 : outerNodeOpacity }} />
              <motion.circle cx="480" cy="80" r="2.6" fill="#FFF5D6" stroke="#DFBA73" strokeWidth="1" style={{ opacity: reducedMotion ? 1 : midNodeOpacity }} />
              <motion.circle cx="480" cy="150" r="2.2" fill="#FFF5D6" stroke="#DFBA73" strokeWidth="1" style={{ opacity: reducedMotion ? 1 : innerNodeOpacity }} />
            </motion.g>
          </motion.svg>

          {/* Scroll-Linked Right-to-Left Kinetic Background Typography (Emerges after first 2 award cards) */}
          {!reducedMotion && (
            <motion.div
              style={{ opacity: kineticOpacity }}
              className="hidden lg:flex pointer-events-none absolute inset-0 flex-col justify-between py-[14svh] overflow-hidden will-change-[opacity]"
              aria-hidden="true"
            >
              {/* Primary Oversized Embossed Stone-Tint Serif Band (Enters from Right -> Left) */}
              <motion.div
                style={{ x: kineticPrimaryX }}
                className="flex items-baseline gap-10 sm:gap-16 whitespace-nowrap text-[13vw] sm:text-[9.5vw] lg:text-[7.2vw] font-serif font-light tracking-[-0.02em] leading-none text-[#D4C4AF] will-change-transform"
              >
                <span>HONOR</span>
                <span className="text-[#C5A880]/65 text-[0.45em] self-center">✦</span>
                <span className="italic font-normal">PRESTIGE</span>
                <span className="text-[#C5A880]/65 text-[0.45em] self-center">✦</span>
                <span>CRAFTSMANSHIP</span>
                <span className="text-[#C5A880]/65 text-[0.45em] self-center">✦</span>
                <span className="italic font-normal">EXCELLENCE</span>
                <span className="text-[#C5A880]/65 text-[0.45em] self-center">✦</span>
                <span>LEGACY</span>
              </motion.div>
            </motion.div>
          )}

          {/* Single-Layer Slow-Speed Background Depth Elements (1 GPU composite layer, pure scroll opacity) */}
          {!reducedMotion && (
            <motion.div
              style={{ y: slowDepthY, opacity: slowDepthOpacity }}
              className="pointer-events-none hidden lg:block absolute inset-0 overflow-hidden transform-gpu"
              aria-hidden="true"
            >
              {/* Lower-Right Slow Antique Bronze Studio Dot Cluster (1 CSS node instead of 20 SVG circles) */}
              <div
                className="absolute right-[28%] bottom-[16%] w-[65px] h-[52px]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle, rgba(140,109,63,0.6) 1.55px, transparent 1.55px)',
                  backgroundSize: '13px 13px',
                }}
              />

              {/* Far-Left Vertical Architectural Scale Rail */}
              <div className="absolute left-5 top-[28%] flex flex-col items-center gap-3">
                <span className="w-px h-16 bg-gradient-to-b from-transparent via-[#8C6D3F]/75 to-transparent" />
                <span
                  className="text-[8.5px] font-mono uppercase tracking-[0.34em] text-[#8C6D3F]/80 font-medium"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  EST. 2019 · ARCHIVAL HONORS
                </span>
                <span className="w-px h-16 bg-gradient-to-b from-transparent via-[#8C6D3F]/75 to-transparent" />
              </div>

              {/* Far-Right Vertical Architectural Scale Rail */}
              <div className="absolute right-5 top-[34%] flex flex-col items-center gap-3">
                <span className="w-px h-16 bg-gradient-to-b from-transparent via-[#8C6D3F]/75 to-transparent" />
                <span
                  className="text-[8.5px] font-mono uppercase tracking-[0.34em] text-[#8C6D3F]/80 font-medium"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  DELHI NCR · DUBAI CONCLAVE
                </span>
                <span className="w-px h-16 bg-gradient-to-b from-transparent via-[#8C6D3F]/75 to-transparent" />
              </div>

              {/* Two Delicate Floating 4-Point Brass Stars */}
              <span className="absolute left-[31%] bottom-[26%] text-xs text-[#8C6D3F]/80">
                ✦
              </span>
              <span className="absolute right-[31%] top-[24%] text-xs text-[#8C6D3F]/80">
                ✦
              </span>
            </motion.div>
          )}

          {/* Pinned Bottom-Left Pure Editorial Typography (Isolated memo child — 0 parent re-renders on scroll) */}
          <PinnedScrollPhrase
            pinnedProgress={pinnedProgress}
            reducedMotion={reducedMotion}
          />
        </div>
      </div>

      {/* =================================================================== */}
      {/* PINNED CENTER STAGE (Desktop: sticky centered z-20 | Mobile: clean top header, zero photo collision) */}
      {/* =================================================================== */}
      <div className="relative lg:sticky lg:top-0 lg:h-[100svh] w-full overflow-hidden flex items-center justify-center pt-16 pb-8 lg:py-0 z-20 pointer-events-none">

        {/* Pinned Editorial Center Typography (100% full-opacity visible start to end, nestled inside dome on desktop) */}
        <motion.div
          style={
            reducedMotion
              ? undefined
              : { y: titleY, scale: titleScale }
          }
          className="relative z-10 lg:-mt-28 w-full max-w-[94vw] sm:max-w-md lg:max-w-[440px] xl:max-w-[500px] mx-auto px-3 sm:px-5 text-center will-change-transform"
        >
          <HallOfFameCrestSVG revealed={textEntered} />

          <div className="flex justify-center mb-3">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 rounded-full border border-[#C5A880]/45 bg-[#FAF8F5]/90 text-[#8C6D3F] text-[8px] sm:text-[10.5px] font-mono font-semibold tracking-[0.14em] sm:tracking-[0.2em] uppercase whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C5A880] shrink-0" />
              <span>National &amp; Global Recognition</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#C5A880] shrink-0" />
            </div>
          </div>

          {/* Headline Framed by Botanical Gold Laurels */}
          <div className="flex items-center justify-center gap-2 sm:gap-3.5">
            <LaurelBranchSVG side="left" revealed={textEntered} />
            <div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-light text-[#1C1917] tracking-tight leading-[1.06]">
                Wall of
                <br />
                <span className="fame-shimmer-text italic font-serif font-normal pr-0.5">
                  Fame
                </span>
              </h2>
            </div>
            <LaurelBranchSVG side="right" revealed={textEntered} />
          </div>

          <p className="mt-3 sm:mt-3.5 text-xs sm:text-sm text-[#6B655F] leading-relaxed max-w-[310px] sm:max-w-none mx-auto">
            Honored by cinema icons, civic dignitaries, and national design conclaves across India &amp; Dubai.
          </p>

          {/* Quiet Inline Accolade Strip (Single Parallel Row across all screen widths) */}
          <div className="mt-4 sm:mt-5 inline-flex flex-nowrap items-center justify-center gap-x-1.5 min-[375px]:gap-x-2 sm:gap-x-3 whitespace-nowrap text-[7.5px] min-[375px]:text-[8.5px] sm:text-[9.5px] lg:text-[10px] font-mono uppercase tracking-[0.04em] min-[375px]:tracking-[0.06em] sm:tracking-[0.11em] text-[#8C6D3F]">
            <span className="inline-flex items-center gap-1 sm:gap-1.5 font-semibold text-[#1C1917] shrink-0">
              <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#8C6D3F] shrink-0" />
              <span><span ref={awardCountRef}>{reducedMotion ? 8 : 0}</span>+ Awards</span>
            </span>
            <span className="text-[#C5A880]/60 shrink-0">·</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#8C6D3F] fill-[#DFBA73]/40 shrink-0" />
              Celebrity Endorsed
            </span>
            <span className="text-[#C5A880]/60 shrink-0">·</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <ShieldCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#8C6D3F] shrink-0" />
              VIP Dignitaries
            </span>
          </div>
        </motion.div>
      </div>

      {/* =================================================================== */}
      {/* MOBILE-ONLY INFINITE LEFT-TO-RIGHT MARQUEE PLAQUE CARDS             */}
      {/* (Self-contained details + description + touch/hover effect, no modal) */}
      {/* =================================================================== */}
      <div className="relative z-10 lg:hidden w-full overflow-hidden pt-2 pb-16 sm:pb-20">
        {/* Soft Ivory Edge Fades */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-16 bg-gradient-to-r from-[#FAF8F5] via-[#FAF8F5]/80 to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-16 bg-gradient-to-l from-[#FAF8F5] via-[#FAF8F5]/80 to-transparent z-10"
          aria-hidden="true"
        />

        <div
          className="fame-mobile-marquee px-3 gap-4 sm:gap-5 py-3"
          data-paused={activeMobileKey !== null ? 'true' : 'false'}
        >
          {duplicatedAwards.map((item, index) => {
            const cardKey = `${item.id}-${index}`
            const isActive = activeMobileKey === cardKey

            return (
              <article
                key={cardKey}
                onPointerDown={() => setActiveMobileKey(cardKey)}
                onPointerUp={() => setActiveMobileKey(null)}
                onPointerCancel={() => setActiveMobileKey(null)}
                onPointerLeave={() => setActiveMobileKey(null)}
                className={`fame-mobile-card group relative flex-shrink-0 w-[295px] sm:w-[335px] rounded-2xl bg-white border overflow-hidden flex flex-col select-none touch-pan-y transition-[transform,box-shadow,border-color] duration-300 ease-out ${
                  isActive
                    ? 'border-[#C5A880]/75 -translate-y-1.5 shadow-[0_16px_36px_-8px_rgba(197,168,128,0.28)]'
                    : 'border-[#E7E3DC] hover:border-[#C5A880]/75 hover:-translate-y-1.5 shadow-[0_4px_20px_rgba(28,25,23,0.04)] hover:shadow-[0_16px_36px_-8px_rgba(197,168,128,0.25)]'
                }`}
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                {/* Passe-Partout Gallery Photo Inset */}
                <div className="p-3 pb-0">
                  <div className="relative w-full h-48 sm:h-56 rounded-xl overflow-hidden bg-[#F2EDE4] border border-[#EFECE6]">
                    <Image
                      src={item.image}
                      alt={`${item.awardName} — Presented by ${item.presenterName}`}
                      fill
                      sizes="(max-width: 640px) 295px, 335px"
                      quality={75}
                      decoding="async"
                      loading={index < 3 ? 'eager' : 'lazy'}
                      className={`object-cover object-[center_8%] transition-transform duration-500 ease-out ${
                        isActive ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                    />

                    {/* Top-Left Category Glass Micro-Pill */}
                    <div className="absolute top-2 left-2 z-10 pointer-events-none">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-medium tracking-wider uppercase bg-black/35 backdrop-blur-[3px] text-white/95 border border-white/20">
                        <Sparkles className="w-2.5 h-2.5 text-[#DFBA73]" />
                        {item.category}
                      </span>
                    </div>

                    {/* Bottom Presenter Vignette */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pt-7 pb-2.5 px-3 z-10 flex items-center text-white">
                      <div className="flex items-center gap-1.5 truncate">
                        <Award className="w-3.5 h-3.5 text-[#DFBA73] flex-shrink-0" />
                        <span className="text-[11.5px] font-medium tracking-tight truncate text-white/95">
                          Presented by {item.presenterName}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Plaque Card Body with Full Details & Description */}
                <div className="p-4 flex flex-col flex-grow justify-between bg-white">
                  <div>
                    <h3
                      className={`text-base font-serif font-bold transition-colors leading-snug line-clamp-1 ${
                        isActive ? 'text-[#8C6D3F]' : 'text-[#1C1917] group-hover:text-[#8C6D3F]'
                      }`}
                    >
                      {item.awardName}
                    </h3>

                    <p className="mt-1 text-[11.5px] text-[#78716C] font-sans line-clamp-1">
                      {item.presenterRole}
                    </p>

                    <div className="mt-3 relative pl-3 border-l-2 border-[#C5A880]/55 py-0.5 bg-[#FAF8F5]/70 rounded-r-md pr-2">
                      <p className="text-[11.5px] text-[#57534E] line-clamp-3 leading-relaxed italic">
                        &ldquo;{item.description}&rdquo;
                      </p>
                    </div>
                  </div>

                  {/* Card Meta Footer */}
                  <div className="mt-3.5 pt-2.5 border-t border-[#F2EDE4] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[10.5px] text-[#8C857E] font-medium truncate">
                      {item.conclave}
                    </span>
                    <span className="text-[9.5px] font-semibold text-[#8C6D3F] uppercase tracking-wider shrink-0">
                      Verified Award
                    </span>
                  </div>
                </div>

                {/* Bottom Golden Animated Progress Bar on Hover or Touch */}
                <div className="w-full h-1 bg-[#F2EDE4]/80 overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r from-[#C5A880] via-[#DFBA73] to-[#8C6D3F] transition-[width] duration-700 ease-out ${
                      isActive ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </div>
              </article>
            )
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* DESKTOP SCROLLING EDITORIAL AWARD GALLERY (Unchanged Desktop Look)  */}
      {/* =================================================================== */}
      <div className="hidden lg:block relative z-10 overflow-visible pt-[8svh] pb-32 px-6 pointer-events-none w-full max-w-[1600px] mx-auto">
        {AWARDS_DATA.map((item, idx) => (
          <AwardCard
            key={item.id}
            item={item}
            idx={idx}
            onSelect={setSelectedAward}
          />
        ))}
      </div>

      {/* =================================================================== */}
      {/* INTERACTIVE AWARD CITATION LIGHTBOX (Opens on clicking any photo)   */}
      {/* =================================================================== */}
      <AnimatePresence>
        {selectedAward && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSelectedAward(null)}
            className="fixed inset-0 z-50 bg-[#12100E]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={selectedAward.awardName}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[90svh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#FAF8F5] border border-[#E7E3DC] shadow-2xl flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedAward(null)}
                aria-label="Close award details"
                className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-20 w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[#FAF8F5]/95 border border-[#E7E3DC] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF8F5] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative w-full aspect-[3/2] shrink-0 bg-[#EAE3DA]">
                <Image
                  src={selectedAward.image}
                  alt={selectedAward.awardName}
                  fill
                  sizes="(max-width: 640px) 100vw, 672px"
                  quality={85}
                  className="object-cover object-center"
                />
              </div>

              <div className="p-4 sm:p-6 lg:p-7 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8C6D3F] font-semibold">
                    {selectedAward.category}
                  </span>
                  <h3 className="mt-2 text-xl sm:text-2xl font-serif font-bold text-[#1C1917] leading-snug">
                    {selectedAward.awardName}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-[#57534E]">
                    Presented by <span className="text-[#1C1917] font-semibold">{selectedAward.presenterName}</span>
                  </p>
                  <p className="text-[11px] text-[#78716C]">
                    {selectedAward.presenterRole}
                  </p>
                  <p className="mt-4 pl-3 border-l-2 border-[#C5A880] text-xs sm:text-[13px] text-[#44403C] italic leading-relaxed">
                    &ldquo;{selectedAward.description}&rdquo;
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-[#E7E3DC] flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#78716C]">
                  <span className="truncate pr-2">{selectedAward.conclave}</span>
                  <span className="text-[#8C6D3F] font-semibold shrink-0">Verified Honor</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
