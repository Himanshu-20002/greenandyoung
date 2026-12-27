'use client'

import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { Phone, MessageCircle, Star, Sparkles, Shield, User, Award, ArrowRight, ArrowUpRight, Calendar, Users, ChevronLeft, ChevronRight, Compass, Layers, Video } from 'lucide-react'
import { useEffect, useState, useRef, TouchEvent, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { useSessionContext } from '@/components/session-provider'
import { trackHeroEvent } from '@/app/admin/actions/heroSlides'
import { siteConfig } from '@/lib/site-config'
import { openEstimateSheet } from './bottom-sheet-form'


interface PortfolioItem {
  id?: string
  imageUrl: string
  title?: string | null
}

interface HeroSlide {
  id: string
  bgImage: string
  frameImage: string
  badgeText: string
  badgeLabel: string
  imageAlt?: string | null
  campaignName?: string | null
  categoryId: string
  packageId: string | null
  category: {
    id: string
    name: string
    slug: string
    gender: string
  }
  package?: {
    id: string
    title: string
    slug: string
    portfolioItems: PortfolioItem[]
  } | null
}

interface Props {
  slides?: HeroSlide[]
}

const fallbackSlides: HeroSlide[] = [
  {
    id: 'slide-penthouse',
    bgImage: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg',
    frameImage: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg',
    badgeText: 'Free 3D Laser Measurement',
    badgeLabel: 'COMPLETE HOME SETUP',
    imageAlt: 'Complete Luxury Living & Penthouse Setup by Green & Young',
    campaignName: 'Penthouse Campaign',
    categoryId: 'turnkey-residences',
    packageId: 'pkg-3bhk-turnkey',
    category: {
      id: 'turnkey-residences',
      name: 'Complete Home Residences',
      slug: 'turnkey-residences',
      gender: 'RESIDENTIAL'
    },
    package: {
      id: 'pkg-3bhk-turnkey',
      title: '3 BHK Complete Home Setup',
      slug: '3-bhk-turnkey',
      portfolioItems: [
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg', title: 'Duplex Living Lounge' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/dining-suite.jpg', title: 'Monolith Quartzite Dining' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg', title: 'German Blum Island' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg', title: 'Master Bedroom Suite' }
      ]
    }
  },
  {
    id: 'slide-kitchen',
    bgImage: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg',
    frameImage: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg',
    badgeText: 'German Blum Modular Joinery',
    badgeLabel: '10-YEAR WARRANTY',
    imageAlt: 'German Modular Kitchen Architecture by Green & Young',
    campaignName: 'Modular Kitchen Campaign',
    categoryId: 'modular-kitchens',
    packageId: 'pkg-island-kitchen',
    category: {
      id: 'modular-kitchens',
      name: 'Modular Kitchens',
      slug: 'modular-kitchens',
      gender: 'RESIDENTIAL'
    },
    package: {
      id: 'pkg-island-kitchen',
      title: 'Island Modular Kitchen',
      slug: 'island-modular-kitchen',
      portfolioItems: [
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg', title: 'Quartz Waterfall Island' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen-2.jpg', title: 'Concealed Appliance Wall' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/dining-suite.jpg', title: 'Integrated Breakfast Bar' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/interiors/walkin-wardrobe.jpg', title: 'Fluted Glass Storage' }
      ]
    }
  },
  {
    id: 'slide-suite',
    bgImage: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg',
    frameImage: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg',
    badgeText: 'Master Suites & Dressing Ateliers',
    badgeLabel: '45-DAY HANDOVER',
    imageAlt: 'Bespoke Master Suite & Walk-In Wardrobe by Green & Young',
    campaignName: 'Master Suite Campaign',
    categoryId: 'master-suites',
    packageId: 'pkg-master-suite',
    category: {
      id: 'master-suites',
      name: 'Master Suites',
      slug: 'master-suites',
      gender: 'RESIDENTIAL'
    },
    package: {
      id: 'pkg-master-suite',
      title: 'Master Bedroom Suite',
      slug: 'master-suite',
      portfolioItems: [
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg', title: 'Acoustic Headboard Wall' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/interiors/walkin-wardrobe.jpg', title: 'Walk-In Dressing Suite' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/mandir-sanctuary.jpg', title: 'Backlit Onyx Mandir' },
        { imageUrl: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/spa-bathroom.jpg', title: 'Calacatta Spa Washroom' }
      ]
    }
  }
]

export function Hero({ slides = [] }: Props) {
  const activeSlides = slides.length > 0 ? slides : fallbackSlides
  const router = useRouter()
  const { session } = useSessionContext()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isInView, setIsInView] = useState(true)
  const [particles, setParticles] = useState<{ id: number; left: string; size: number; delay: number; duration: number }[]>([])
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting)
      },
      { threshold: 0.05 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? activeSlides.length - 1 : prev - 1))
  }, [activeSlides.length])

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev === activeSlides.length - 1 ? 0 : prev + 1))
  }, [activeSlides.length])

  useEffect(() => {
    if (!isInView) {
      setParticles([])
      return
    }
    // Generate tiny, star-like falling glitter particles on slide change
    const newParticles = Array.from({ length: 45 }).map((_, i) => ({
      id: Date.now() + i,
      left: `${Math.random() * 100}%`, // Spanned across full width so they are visible on the sides
      size: Math.random() * 2.2 + 1.2,      // 1.2px to 3.4px (tiny star-like)
      delay: Math.random() * 0.9,          // Spread delay up to 0.9s
      duration: Math.random() * 0.8 + 2.6  // ~3 seconds fall time
    }))
    setParticles(newParticles)

    const timer = setTimeout(() => {
      setParticles([])
    }, 4500)

    return () => clearTimeout(timer)
  }, [currentIndex])


  // Touch Swipes
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)

  const filmStripRef = useRef<HTMLDivElement>(null)
  const activeSlide = activeSlides[currentIndex]
  const prevIndex = currentIndex === 0 ? activeSlides.length - 1 : currentIndex - 1
  const nextIndex = currentIndex === activeSlides.length - 1 ? 0 : currentIndex + 1
  const prevSlide = activeSlides[prevIndex]
  const nextSlide = activeSlides[nextIndex]
  const trackedSlidesRef = useRef<Set<string>>(new Set())

  // Impression & A/B Shuffling on Load
  useEffect(() => {
    setIsLoaded(true)
    // A/B Testing traffic split: randomly start on one of the active slides
    if (activeSlides.length > 1) {
      const randomIndex = Math.floor(Math.random() * activeSlides.length)
      setCurrentIndex(randomIndex)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (activeSlide && !activeSlide.id.startsWith('fallback-')) {
      if (!trackedSlidesRef.current.has(activeSlide.id)) {
        trackedSlidesRef.current.add(activeSlide.id)
        trackHeroEvent(activeSlide.id, 'IMPRESSION')
      }
    }
  }, [currentIndex, activeSlide])

  // Autoplay Rotation (7.5 Seconds)
  useEffect(() => {
    if (isPaused || !isInView) return
    const interval = setInterval(() => {
      handleNext()
    }, 7500)
    return () => clearInterval(interval)
  }, [isPaused, isInView, handleNext])

  const handleDotClick = (idx: number) => {
    setCurrentIndex(idx)
  }

  const handleCTAClick = (_e?: React.MouseEvent) => {
    if (activeSlide && !activeSlide.id.startsWith('fallback-')) {
      trackHeroEvent(activeSlide.id, 'CLICK')
    }
  }


  // Swipe handlers
  const handleTouchStart = (e: TouchEvent) => {
    setIsPaused(true)
    setTouchStart(e.targetTouches[0].clientX)
  }

  const handleTouchMove = (e: TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = () => {
    setIsPaused(false)
    if (!touchStart || !touchEnd) return
    const distance = touchStart - touchEnd
    const isLeftSwipe = distance > 50
    const isRightSwipe = distance < -50

    if (isLeftSwipe) {
      handleNext()
    } else if (isRightSwipe) {
      handlePrev()
    }
    setTouchStart(null)
    setTouchEnd(null)
  }

  const values = [
    { title: '3D Laser Survey', desc: '0.5mm Bare-Shell Precision Scan', icon: Compass },
    { title: 'German Millwork', desc: 'Factory CNC & Blum Hardware', icon: Layers },
    { title: '10-Year Warranty', desc: 'Termite & Moisture Shield', icon: Shield },
    { title: 'Live CCTV Feed', desc: '24/7 Mobile Site Transparency', icon: Video }
  ]

  const defaultFilmStrip = [
    { name: 'Duplex Living', image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/penthouse-living.jpg' },
    { name: 'Modular Kitchens', image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385121/green-and-young/interiors/modular-kitchen.jpg' },
    { name: 'Master Suites', image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/master-suite.jpg' },
    { name: 'Dining Suites', image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/dining-suite.jpg' },
    { name: 'Walk-In Closets', image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385122/green-and-young/interiors/walkin-wardrobe.jpg' },
    { name: 'Sacred Mandirs', image: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385120/green-and-young/interiors/mandir-sanctuary.jpg' }
  ]

  // Choose display list for film strip based on active slide package portfolio
  const hasPackagePortfolio = activeSlide?.package?.portfolioItems && activeSlide.package.portfolioItems.length > 0
  const portfolioItems = hasPackagePortfolio
    ? activeSlide.package!.portfolioItems
    : []

  const linkedHref = '#services'

  return (
    <>
      {/* SECTION 1: Clean 100vh First Viewport Fold (Zero Cutoffs) */}
      <section
        ref={heroRef}
        id="home"
        className="min-h-[100dvh] lg:h-[100dvh] bg-white pt-40 sm:pt-32 lg:pt-22 pb-4 sm:pb-6 px-4 md:px-8 relative overflow-hidden flex flex-col justify-between"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Background Slides Carousel - Clean airy white aesthetic with soft white fades */}
        <div className="absolute inset-0 z-0 overflow-hidden select-none">
          {activeSlides.map((slide, idx) => {
            // Lazy load non-active slides (only mount image tag for current, next or previous slides)
            const isNear = Math.abs(idx - currentIndex) <= 1 || (idx === 0 && currentIndex === activeSlides.length - 1) || (idx === activeSlides.length - 1 && currentIndex === 0)
            if (!isNear) return null

            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === currentIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
              >
                <Image
                  src={slide.bgImage}
                  alt={slide.imageAlt || 'Luxury backdrop'}
                  fill
                  priority={idx === 0}
                  sizes="100vw"
                  className="object-cover object-center scale-105"
                />
              </div>
            )
          })}
          {/* Clean, unwashed real photo — only a tight white bottom edge fade into the white lookbook section */}
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0.92) 4%, rgba(255,255,255,0) 14%)' }}
          />
        </div>

        {/* Glow overlays */}
        <div className="absolute top-1/4 left-1/10 w-80 h-80 rounded-full pointer-events-none z-0" style={{ background: 'radial-gradient(circle, rgba(197,168,128,0.12) 0%, transparent 70%)' }} />
        <div className="absolute bottom-1/3 right-1/10 w-96 h-96 rounded-full pointer-events-none z-0" style={{ background: 'radial-gradient(circle, rgba(197,168,128,0.1) 0%, transparent 70%)' }} />

        {/* Main Split Grid (Content & Model) */}
        <div className="max-w-7xl mx-auto w-full flex-grow flex items-center z-10 py-1 sm:py-2 relative">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-center w-full">

            {/* LEFT COLUMN: Text Content & Actions */}
            <div
              className={`lg:col-span-7 space-y-3 sm:space-y-4 md:space-y-4 transform transition-all duration-1000 order-2 lg:order-1 ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
            >
              {/* Tagline */}
              <div className="space-y-1.5 sm:space-y-2">
                <span className="text-[#F3D8A0] font-semibold text-[11px] sm:text-xs tracking-[0.3em] uppercase block [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">
                  Welcome to {siteConfig.name}
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-[38px] xl:text-[44px] font-serif font-extrabold text-white leading-[1.15] tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.45)]">
                  Design Your Home<br />
                  With The <span className="bg-gradient-to-r from-[#F3D8A0] via-[#FFEAA7] to-[#DFBA73] bg-clip-text text-transparent font-serif italic font-medium drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">Experts.</span>
                </h1>
                <p className="text-base sm:text-lg lg:text-xl font-medium text-[#F5E6CC] tracking-wide mt-1 [text-shadow:0_1px_12px_rgba(0,0,0,0.45)]">
                  3D Design &amp; Measurement.
                </p>
              </div>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/90 max-w-md leading-relaxed font-medium [text-shadow:0_1px_10px_rgba(0,0,0,0.45)] line-clamp-2">
                7+ Years of Design Excellence. Turning bare-shell houses into luxury dream homes across Noida &amp; Delhi NCR.
              </p>

              {/* Dynamic Custom Promotions Badge */}
              <div className="inline-flex items-center gap-3 bg-white/90 border border-[#DFBA73]/50 rounded-xl p-2 sm:p-2.5 pr-4 max-w-md shadow-[0_8px_28px_rgba(28,25,23,0.12)] backdrop-blur-md">
                <div className="bg-gradient-to-r from-[#DFBA73] to-[#B59250] text-[#1C1917] font-extrabold text-[8.5px] uppercase tracking-widest px-2.5 py-1 rounded-lg shadow-xs">
                  {activeSlide.badgeLabel || 'FREE 3D CONSULTATION'}
                </div>
                <div className="text-left">
                  <span className="block text-[#1C1917] font-serif font-bold text-xs sm:text-sm tracking-wide leading-tight">
                    {activeSlide.badgeText || '3D Design & Measurement'}
                  </span>
                  <span className="block text-[8px] uppercase tracking-widest text-[#6B5D50] mt-0.5">
                    Complete Home Setup
                  </span>
                </div>
              </div>

              {/* Stats Badges */}
              <div className="grid grid-cols-3 gap-2.5 max-w-md border-t border-b border-white/25 py-2.5">
                <div className="text-center sm:text-left flex flex-col sm:flex-row items-center gap-2">
                  <div className="w-8 h-8 rounded-full border border-[#DFBA73]/60 flex items-center justify-center bg-white/90 shrink-0 shadow-xs">
                    <Users className="w-4 h-4 text-[#9A7842]" />
                  </div>
                  <div>
                    <span className="block text-sm sm:text-base font-extrabold text-white tracking-wide leading-tight [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">500+</span>
                    <span className="block text-[8.5px] text-white/85 uppercase font-bold tracking-wider mt-0.5 [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]">Homes Crafted</span>
                  </div>
                </div>
                <div className="text-center sm:text-left flex flex-col sm:flex-row items-center gap-2 border-l border-r border-white/25 px-2">
                  <div className="w-8 h-8 rounded-full border border-[#DFBA73]/60 flex items-center justify-center bg-white/90 shrink-0 shadow-xs">
                    <Star className="w-4 h-4 text-[#9A7842]" />
                  </div>
                  <div>
                    <span className="block text-sm sm:text-base font-extrabold text-white tracking-wide leading-tight [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">7+ Years</span>
                    <span className="block text-[8.5px] text-white/85 uppercase font-bold tracking-wider mt-0.5 [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]">Excellence</span>
                  </div>
                </div>
                <div className="text-center sm:text-left flex flex-col sm:flex-row items-center gap-2">
                  <div className="w-8 h-8 rounded-full border border-[#DFBA73]/60 flex items-center justify-center bg-white/90 shrink-0 shadow-xs">
                    <Award className="w-4 h-4 text-[#9A7842]" />
                  </div>
                  <div>
                    <span className="block text-sm sm:text-base font-extrabold text-white tracking-wide leading-tight [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">10-Year</span>
                    <span className="block text-[8.5px] text-white/85 uppercase font-bold tracking-wider mt-0.5 [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]">Warranty</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button type="button" onClick={(e) => { handleCTAClick(e); openEstimateSheet(); }} className="bg-gradient-to-r from-[#DFBA73] to-[#B59250] text-[#1C1917] text-center font-extrabold text-xs uppercase tracking-widest px-7 py-3.5 rounded-xl shadow-[0_8px_24px_rgba(181,146,80,0.3)] hover:from-[#C9A45C] hover:to-[#9A7842] transition-all flex items-center justify-center gap-2 cursor-pointer"><Calendar className="w-4 h-4" /> Plan Your Dream Home</button>
                <a
                  href={`tel:${siteConfig.phone.primaryRaw}`}
                  className="bg-white/90 border border-white/60 hover:bg-white text-[#1C1917] text-center font-extrabold text-xs uppercase tracking-widest px-6 py-3.5 rounded-xl shadow-sm backdrop-blur-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Phone className="w-4 h-4 text-[#9A7842]" />
                  Let&apos;s Talk
                </a>
                <a
                  href={siteConfig.whatsapp.directLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white/90 border border-white/60 hover:bg-white text-[#1C1917] text-center font-extrabold text-xs uppercase tracking-widest px-6 py-3.5 rounded-xl shadow-sm backdrop-blur-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  WhatsApp
                </a>
              </div>
            </div>

            {/* RIGHT COLUMN: Glowing Gold Circle & Model Portrait */}
            <div
              className={`lg:col-span-5 flex flex-col justify-center items-center order-1 lg:order-2 relative py-4 sm:py-6 ${isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                } transition-all duration-1000`}
            >
              {/* Glowing Golden Circle (Behind Model) */}
              <div className="absolute w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] rounded-full border border-accent/30 bg-gradient-to-tr from-accent/5 via-accent/20 to-transparent shadow-[0_0_80px_rgba(197,168,128,0.15)] animate-pulse" />
              <div className="absolute w-[250px] h-[250px] sm:w-[340px] sm:h-[340px] rounded-full border-[0.5px] border-accent/10" />

              {/* Falling Golden Glitter Particles (Behind Mirror) */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                <AnimatePresence>
                  {particles.map((p) => (
                    <motion.div
                      key={p.id}
                      initial={{ y: -60, opacity: 0, scale: 0.3, rotate: 0 }}
                      animate={{
                        y: [-50, 550],
                        opacity: [0, 0.9, 0.4, 0.9, 0.4, 0.9, 0],
                        scale: [0.3, 1, 0.7, 1, 0.7, 1, 0],
                        rotate: [0, 180, 360],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        delay: p.delay,
                        duration: p.duration,
                        ease: 'linear',
                      }}
                      className="absolute rounded-full bg-gradient-to-tr from-[#FFEAA7] via-[#DFBA73] to-[#B59250]"
                      style={{
                        left: p.left,
                        width: p.size,
                        height: p.size,
                        boxShadow: '0 0 5px rgba(223, 186, 115, 0.95)',
                      }}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {/* Royal Triptych Mirror Ensemble */}
              <div className="relative flex items-center justify-center">
                {/* LEFT COMPANION MIRROR (Cascading 3-Panel Faceted Shape - Vanishing Faded Top, No Top Border) */}
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute -left-14 sm:-left-22 md:-left-30 lg:-left-34 xl:-left-42 top-1/2 -translate-y-1/2 w-[75px] h-[220px] sm:w-[115px] sm:h-[285px] lg:w-[135px] lg:h-[315px] xl:w-[145px] xl:h-[335px] z-10 opacity-55 sm:opacity-60 hover:opacity-95 hover:scale-[1.03] transition-all duration-500 cursor-pointer group/left drop-shadow-[0_10px_25px_rgba(140,109,69,0.18)]"
                  style={{ transform: 'perspective(1000px) rotateY(-6deg)' }}
                  aria-label="Previous interior slide"
                >
                  <svg viewBox="0 0 160 380" className="w-full h-full overflow-visible" fill="none">
                    <defs>
                      <clipPath id="leftMirrorClip">
                        <path d="M 0 380 L 0 135 L 52 90 L 106 45 Q 135 15 160 30 L 160 380 Z" />
                      </clipPath>
                      {/* Top Fade Mask: Dissolves the top of the mirror into thin air */}
                      <linearGradient id="leftTopFadeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                        <stop offset="25%" stopColor="#ffffff" stopOpacity="0.2" />
                        <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                        <stop offset="75%" stopColor="#ffffff" stopOpacity="1" />
                        <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                      </linearGradient>
                      <mask id="leftTopMask">
                        <rect width="160" height="380" fill="url(#leftTopFadeGrad)" />
                      </mask>
                      {/* Fading Gold Stroke Gradient (Border fades to 0 at the top) */}
                      <linearGradient id="leftGoldBorderFade" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0%" stopColor="#DFBA73" stopOpacity="0.85" />
                        <stop offset="50%" stopColor="#DFBA73" stopOpacity="0.65" />
                        <stop offset="75%" stopColor="#DFBA73" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#DFBA73" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="leftGoldDashFade" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0%" stopColor="#B59250" stopOpacity="0.6" />
                        <stop offset="50%" stopColor="#B59250" stopOpacity="0.45" />
                        <stop offset="75%" stopColor="#B59250" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#B59250" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="leftMirrorGrad" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
                        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                      </linearGradient>
                      <radialGradient id="leftMirrorVignette" cx="50%" cy="50%" r="50%">
                        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
                      </radialGradient>
                    </defs>

                    {/* Clipped Image & Vignette with Top Fade Mask */}
                    <g clipPath="url(#leftMirrorClip)" mask="url(#leftTopMask)">
                      <image
                        href={prevSlide.frameImage}
                        width="160"
                        height="380"
                        preserveAspectRatio="xMidYMid slice"
                        className="scale-105 group-hover/left:scale-110 transition-transform duration-700"
                      />
                      <rect width="160" height="380" fill="url(#leftMirrorGrad)" />
                      <rect width="160" height="380" fill="url(#leftMirrorVignette)" />
                    </g>

                    {/* Outer Gold Border - NO BORDER AT THE TOP, Open path fading upwards */}
                    <path
                      d="M 1.5 135 L 1.5 379 L 158.5 379 L 158.5 45"
                      stroke="url(#leftGoldBorderFade)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      fill="none"
                      className="drop-shadow-[0_0_6px_rgba(223,186,115,0.3)]"
                    />

                    {/* Inner Dashed Gold Stitching - NO BORDER AT THE TOP */}
                    <path
                      d="M 4.5 138 L 4.5 376 L 155.5 376 L 155.5 48"
                      stroke="url(#leftGoldDashFade)"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Vertical Panel Divider Line 1 (Dotted & Fading to Top) */}
                    <line x1="52" y1="90" x2="52" y2="380" stroke="url(#leftGoldBorderFade)" strokeWidth="1.2" strokeDasharray="2 3.5" />

                    {/* Vertical Panel Divider Line 2 (Dotted & Fading to Top) */}
                    <line x1="106" y1="45" x2="106" y2="380" stroke="url(#leftGoldBorderFade)" strokeWidth="1.2" strokeDasharray="2 3.5" />
                  </svg>

                  {/* Left Pill Tag Indicator */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-white/90 border border-[#DFBA73]/60 text-[8px] sm:text-[9px] font-mono text-[#8C6D45] tracking-wider uppercase whitespace-nowrap opacity-0 group-hover/left:opacity-100 transition-opacity z-20 flex items-center gap-1 shadow-sm">
                    <ChevronLeft className="w-2.5 h-2.5" />
                    <span>Prev</span>
                  </div>
                </button>

                {/* Main Mirror Frame Wrapper - Dimensions & Styling 100% Locked */}
                <div className="relative w-[300px] h-[380px] sm:w-[340px] sm:h-[430px] z-20 shrink-0">
                  {/* Traditional Indian Palace Jharokha Arch Crown */}
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 w-24 h-10 z-20 text-[#DFBA73] drop-shadow-[0_4px_10px_rgba(223,186,115,0.6)] pointer-events-none">
                    <svg viewBox="0 0 100 40" fill="currentColor" className="w-full h-full">
                      <circle cx="50" cy="2" r="3" fill="#FFFFFF" className="animate-pulse" />
                    </svg>
                  </div>

                  {/* Top Left Gold Leaf Scroll Flourish */}
                  <div className="absolute top-2 left-6 w-10 h-10 sm:w-12 sm:h-12 text-[#DFBA73]/95 z-20 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2 22 C6 18, 12 18, 14 12 C14 8, 10 10, 8 12 C6 14, 8 8, 12 6 C16 4, 20 2, 22 2" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* Top Right Gold Leaf Scroll Flourish */}
                  <div className="absolute top-2 right-6 w-10 h-10 sm:w-12 sm:h-12 text-[#DFBA73]/95 z-20 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] scale-x-[-1]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2 22 C6 18, 12 18, 14 12 C14 8, 10 10, 8 12 C6 14, 8 8, 12 6 C16 4, 20 2, 22 2" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* Indian Golden Premium Mirror Outer Ring */}
                  <div className="absolute inset-[-10px] sm:inset-[-12px] rounded-t-full rounded-b-[2.5rem] border-[4px] border-[#DFBA73] pointer-events-none z-10 shadow-[0_20px_45px_rgba(181,146,80,0.22),0_0_25px_rgba(223,186,115,0.3)]">
                    <div className="absolute inset-[3px] rounded-t-full rounded-b-[2.2rem] border-[1.5px] border-dashed border-[#B59250]" />
                    <div className="absolute inset-[-6px] rounded-t-full rounded-b-[2.7rem] border border-[#FFEAA7]/50" />
                  </div>

                  {/* Model Image Frame - Linked to the package / category detail */}
                  <a
                    href={linkedHref}
                    onClick={handleCTAClick}
                    className="relative w-full h-full rounded-t-full rounded-b-3xl overflow-hidden border border-accent/30 shadow-inner bg-white/60 group block cursor-pointer"
                  >
                    <Image
                      src={activeSlide.frameImage}
                      alt={activeSlide.imageAlt || `${siteConfig.name} Interior Showcase`}
                      fill
                      priority
                      sizes="(max-width: 640px) 300px, 340px"
                      className="object-cover object-center scale-[1.03] group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-white/25 via-transparent to-transparent opacity-60" />
                  </a>
                </div>

                {/* RIGHT COMPANION MIRROR (Cascading 3-Panel Faceted Shape - Vanishing Faded Top, No Top Border) */}
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute -right-14 sm:-right-22 md:-right-30 lg:-right-34 xl:-right-42 top-1/2 -translate-y-1/2 w-[75px] h-[220px] sm:w-[115px] sm:h-[285px] lg:w-[135px] lg:h-[315px] xl:w-[145px] xl:h-[335px] z-10 opacity-55 sm:opacity-60 hover:opacity-95 hover:scale-[1.03] transition-all duration-500 cursor-pointer group/right drop-shadow-[0_10px_25px_rgba(140,109,69,0.18)]"
                  style={{ transform: 'perspective(1000px) rotateY(6deg)' }}
                  aria-label="Next interior slide"
                >
                  <svg viewBox="0 0 160 380" className="w-full h-full overflow-visible" fill="none">
                    <defs>
                      <clipPath id="rightMirrorClip">
                        <path d="M 0 380 L 0 30 Q 25 15 54 45 L 108 90 L 160 135 L 160 380 Z" />
                      </clipPath>
                      {/* Top Fade Mask: Dissolves the top of the mirror into thin air */}
                      <linearGradient id="rightTopFadeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                        <stop offset="25%" stopColor="#ffffff" stopOpacity="0.2" />
                        <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
                        <stop offset="75%" stopColor="#ffffff" stopOpacity="1" />
                        <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                      </linearGradient>
                      <mask id="rightTopMask">
                        <rect width="160" height="380" fill="url(#rightTopFadeGrad)" />
                      </mask>
                      {/* Fading Gold Stroke Gradient (Border fades to 0 at the top) */}
                      <linearGradient id="rightGoldBorderFade" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0%" stopColor="#DFBA73" stopOpacity="0.85" />
                        <stop offset="50%" stopColor="#DFBA73" stopOpacity="0.65" />
                        <stop offset="75%" stopColor="#DFBA73" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#DFBA73" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="rightGoldDashFade" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0%" stopColor="#B59250" stopOpacity="0.6" />
                        <stop offset="50%" stopColor="#B59250" stopOpacity="0.45" />
                        <stop offset="75%" stopColor="#B59250" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#B59250" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="rightMirrorGrad" x1="0" y1="1" x2="0" y2="0">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
                        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                      </linearGradient>
                      <radialGradient id="rightMirrorVignette" cx="50%" cy="50%" r="50%">
                        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
                      </radialGradient>
                    </defs>

                    {/* Clipped Image & Vignette with Top Fade Mask */}
                    <g clipPath="url(#rightMirrorClip)" mask="url(#rightTopMask)">
                      <image
                        href={nextSlide.frameImage}
                        width="160"
                        height="380"
                        preserveAspectRatio="xMidYMid slice"
                        className="scale-105 group-hover/right:scale-110 transition-transform duration-700"
                      />
                      <rect width="160" height="380" fill="url(#rightMirrorGrad)" />
                      <rect width="160" height="380" fill="url(#rightMirrorVignette)" />
                    </g>

                    {/* Outer Gold Border - NO BORDER AT THE TOP, Open path fading upwards */}
                    <path
                      d="M 1.5 45 L 1.5 379 L 158.5 379 L 158.5 135"
                      stroke="url(#rightGoldBorderFade)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      fill="none"
                      className="drop-shadow-[0_0_6px_rgba(223,186,115,0.3)]"
                    />

                    {/* Inner Dashed Gold Stitching - NO BORDER AT THE TOP */}
                    <path
                      d="M 4.5 48 L 4.5 376 L 155.5 376 L 155.5 138"
                      stroke="url(#rightGoldDashFade)"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Vertical Panel Divider Line 1 (Dotted & Fading to Top) */}
                    <line x1="54" y1="45" x2="54" y2="380" stroke="url(#rightGoldBorderFade)" strokeWidth="1.2" strokeDasharray="2 3.5" />

                    {/* Vertical Panel Divider Line 2 (Dotted & Fading to Top) */}
                    <line x1="108" y1="90" x2="108" y2="380" stroke="url(#rightGoldBorderFade)" strokeWidth="1.2" strokeDasharray="2 3.5" />
                  </svg>

                  {/* Right Pill Tag Indicator */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-white/90 border border-[#DFBA73]/60 text-[8px] sm:text-[9px] font-mono text-[#8C6D45] tracking-wider uppercase whitespace-nowrap opacity-0 group-hover/right:opacity-100 transition-opacity z-20 flex items-center gap-1 shadow-sm">
                    <span>Next</span>
                    <ChevronRight className="w-2.5 h-2.5" />
                  </div>
                </button>
              </div>

              {/* Mini Floating Offer Badge on Right (Desktop Only) */}
              <div className="hidden xl:flex absolute -right-6 top-1/6 bg-white/92 border border-[#DFBA73]/45 rounded-2xl p-4 shadow-[0_16px_40px_rgba(28,25,23,0.10)] backdrop-blur-md flex-col items-center gap-1.5 w-48 text-center z-30">
                <span className="text-[8px] font-extrabold uppercase tracking-widest text-[#9A7842]">{activeSlide.badgeLabel}</span>
                <span className="font-serif text-base font-bold text-[#1C1917] leading-tight">{activeSlide.badgeText}</span>
                <span className="text-[8px] uppercase tracking-wider text-[#574E46] font-semibold leading-normal">Exclusive Experience</span>
                <button type="button" onClick={() => openEstimateSheet()} className="mt-1.5 text-[8px] font-extrabold uppercase tracking-widest text-[#1C1917] bg-gradient-to-r from-[#DFBA73] to-[#B59250] px-3.5 py-1.5 rounded-lg flex items-center gap-1 hover:from-[#C9A45C] hover:to-[#9A7842] transition-all cursor-pointer">Plan <ArrowUpRight className="w-2.5 h-2.5 stroke-[2.2]" /></button>
              </div>

              {/* Indicator Dots and Navigation Controls */}
              <div className="flex items-center gap-4 mt-5 justify-center z-20">
                <button
                  onClick={handlePrev}
                  className="w-7 h-7 rounded-full border border-[#1C1917]/15 bg-white/85 hover:border-[#B59250] hover:text-[#9A7842] flex items-center justify-center text-[#1C1917]/75 shadow-xs backdrop-blur-sm transition-all cursor-pointer"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex gap-2.5">
                  {activeSlides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleDotClick(idx)}
                      className={`h-1.5 rounded-full cursor-pointer transition-all ${idx === currentIndex ? 'bg-[#B59250] w-6' : 'bg-[#1C1917]/20 hover:bg-[#1C1917]/40 w-1.5'
                        }`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNext}
                  className="w-7 h-7 rounded-full border border-[#1C1917]/15 bg-white/85 hover:border-[#B59250] hover:text-[#9A7842] flex items-center justify-center text-[#1C1917]/75 shadow-xs backdrop-blur-sm transition-all cursor-pointer"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Bottom Scroll Cue */}
        <div className="w-full flex justify-center pb-2 z-10">
          <a
            href="#hero-lookbook"
            className="inline-flex items-center gap-2 text-[10px] font-mono font-semibold tracking-widest uppercase text-[#8C6D45] hover:text-[#1C1917] transition-colors"
          >
            <span>Explore Spaces &amp; Guarantees</span>
            <span className="animate-bounce text-xs">↓</span>
          </a>
        </div>
      </section>

      {/* SECTION 2: Complete Living Spaces Lookbook & 4 Value Proposition Cards (Seamless Clean White Transition) */}
      <section
        id="hero-lookbook"
        className="relative bg-gradient-to-b from-white via-[#FBF8F3] to-[#FAF8F5] pt-12 pb-16 px-4 md:px-8 overflow-hidden select-none"
      >
        <div className="max-w-7xl mx-auto space-y-8 relative z-10">
          {/* Dynamic Lookbook/Portfolio Film-strip Header */}
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#9A7842] block">
                {hasPackagePortfolio ? `${activeSlide.package?.title} lookbook` : 'Complete Living Spaces'}
              </span>
              <p className="text-xs sm:text-sm text-[#4A423B] font-medium mt-1">
                Real residential transformations &amp; complete home setup across Delhi NCR
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => filmStripRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
                className="w-8 h-8 rounded-full border border-[#1C1917]/15 bg-white hover:bg-[#FAF8F5] hover:border-[#C5A880] flex items-center justify-center text-[#1C1917] hover:text-[#9A7842] transition-all text-xs cursor-pointer shadow-xs"
                aria-label="Scroll Lookbook Left"
              >
                ←
              </button>
              <button
                onClick={() => filmStripRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
                className="w-8 h-8 rounded-full border border-[#1C1917]/15 bg-white hover:bg-[#FAF8F5] hover:border-[#C5A880] flex items-center justify-center text-[#1C1917] hover:text-[#9A7842] transition-all text-xs cursor-pointer shadow-xs"
                aria-label="Scroll Lookbook Right"
              >
                →
              </button>
            </div>
          </div>

          {/* Film Strip Body */}
          <div
            ref={filmStripRef}
            className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 scrollbar-none snap-x"
          >
            {hasPackagePortfolio ? (
              portfolioItems.slice(0, 6).map((item, idx) => (
                <div
                  key={idx}
                  className="flex-shrink-0 w-36 sm:w-44 snap-start group cursor-pointer"
                >
                  {/* Premium dashed border */}
                  <div className="relative border-t-2 border-b-2 border-dashed border-[#8C765C]/30 py-2">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-black/10 shadow-sm">
                      <Image
                        src={item.imageUrl}
                        alt={item.title || 'Portfolio Work'}
                        fill
                        sizes="(max-width: 640px) 144px, 176px"
                        className="object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      {/* Hover light reflection effect */}
                      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-out pointer-events-none" />
                    </div>
                  </div>
                  <span className="block text-[10px] font-bold text-center uppercase tracking-wider text-[#1C1611] group-hover:text-[#8C6D45] mt-2 transition-colors truncate">
                    {item.title || `Curated Living Space ${idx + 1}`}
                  </span>
                </div>
              ))
            ) : (
              defaultFilmStrip.map((cat, idx) => (
                <div
                  key={idx}
                  className="flex-shrink-0 w-36 sm:w-44 snap-start group cursor-pointer"
                >
                  {/* Premium dashed border */}
                  <div className="relative border-t-2 border-b-2 border-dashed border-[#8C765C]/30 py-2">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-black/10 shadow-sm">
                      <Image
                        src={cat.image}
                        alt={cat.name}
                        fill
                        sizes="(max-width: 640px) 144px, 176px"
                        className="object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      {/* Hover light reflection effect */}
                      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-out pointer-events-none" />
                    </div>
                  </div>
                  <span className="block text-[11px] font-bold text-center uppercase tracking-wider text-[#1C1611] group-hover:text-[#8C6D45] mt-2 transition-colors">
                    {cat.name}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Value Proposition Cards at the bottom (Preserved Original Luxury Ivory Cards) */}
          <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 pt-3 sm:pt-4">
            {values.map((v, idx) => {
              const Icon = v.icon
              return (
                <motion.div
                  key={idx}
                  className="bg-gradient-to-br from-[#FCF9F2] to-[#F5ECD7] border border-accent/25 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 flex items-center gap-2 sm:gap-4 backdrop-blur-md hover:border-accent/50 hover:shadow-md transition-all duration-500 group overflow-hidden relative shadow-sm cursor-pointer"
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.96 }}
                >
                  {/* Subtle gold shine sweep */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-out pointer-events-none" />

                  <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full border border-accent/30 flex items-center justify-center bg-accent/5 text-accent flex-shrink-0 group-hover:bg-accent group-hover:text-accent-foreground transition-all duration-500 relative z-10">
                    <Icon className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <div className="relative z-10 min-w-0">
                    <span className="block text-[10px] sm:text-xs font-extrabold text-[#1A140E] uppercase tracking-tight sm:tracking-wider truncate group-hover:text-accent transition-colors duration-300">
                      {v.title}
                    </span>
                    <span className="block text-[8.5px] sm:text-[10px] text-[#4A3E36] mt-0.5 leading-tight font-medium line-clamp-1 sm:line-clamp-none group-hover:text-[#1A140E] transition-colors duration-300">
                      {v.desc}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}