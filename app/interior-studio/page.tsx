import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Compass, Layers, Ruler, FileCheck2, Sparkles } from 'lucide-react'
import { listRoomCategories } from '@/lib/interior/repositories/room-categories'
import { listInteriorPackages } from '@/lib/interior/repositories/packages'
import { STUDIO_HERO_ASSETS } from '@/lib/interior/client/studio-assets'

export const revalidate = 60

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Property Profile',
    description: 'Share your property type, BHK layout, carpet area, and city in under a minute.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Select Rooms',
    description: 'Choose the spaces you want to design and add optional room dimensions.',
    icon: Ruler,
  },
  {
    step: '03',
    title: 'Configure Designs',
    description: 'Explore curated interior products and pair compatible materials, finishes, and colours.',
    icon: Layers,
  },
  {
    step: '04',
    title: 'Review & Request Quote',
    description: 'Review your room-by-room indicative estimate and submit for a tailored consultation.',
    icon: FileCheck2,
  },
]

export default async function InteriorStudioLandingPage() {
  let rooms: Awaited<ReturnType<typeof listRoomCategories>> = []
  let packages: Awaited<ReturnType<typeof listInteriorPackages>> = []

  try {
    ;[rooms, packages] = await Promise.all([
      listRoomCategories({ activeOnly: true }),
      listInteriorPackages({ activeOnly: true }),
    ])
  } catch {
    // Graceful empty fallback if database is temporarily unavailable
    rooms = []
    packages = []
  }

  return (
    <div className="bg-[#FAF8F5]">
      {/* Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8C6D3F]">
              GREEN &amp; YOUNG &middot; SMART INTERIOR STUDIO
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[#1C1917] leading-[1.08]">
              Design your space. <span className="italic text-[#8C6D3F]">Plan your interior.</span>
            </h1>
            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-2xl">
              Explore curated interior designs room by room, compare compatible materials and finishes,
              and receive a transparent server-calculated indicative estimate — no account required.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/interior-studio/start"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] text-[#FAF8F5] text-sm font-medium transition-colors"
              >
                <span>Start My Project</span>
                <ArrowRight className="w-4 h-4 text-[#C5A880]" />
              </Link>
              <Link
                href="/interior-studio/rooms"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#E7E3DC] hover:border-[#C5A880] text-[#1C1917] text-sm font-medium transition-colors"
              >
                <span>Explore Designs</span>
              </Link>
            </div>

            <p className="text-xs text-[#78716C] pt-1">
              Estimates are indicative and subject to on-site measurement verification and applicable taxes.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border border-[#E7E3DC] bg-white shadow-sm aspect-[16/10] lg:aspect-[4/3]">
              <Image
                src={STUDIO_HERO_ASSETS[0].src}
                alt={STUDIO_HERO_ASSETS[0].alt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                quality={78}
                priority
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-[#F1E9E2]/65 border-y border-[#E7E3DC] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6D3F] mb-2">
              HOW IT WORKS
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#1C1917]">
              A calm, structured path from brief to indicative estimate.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {JOURNEY_STEPS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.step}
                  className="bg-white border border-[#E7E3DC] rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="font-mono text-xs text-[#8C6D3F] tracking-widest">
                        {item.step}
                      </span>
                      <div className="w-9 h-9 rounded-full bg-[#FAF8F5] border border-[#E7E3DC] flex items-center justify-center text-[#8C6D3F]">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="font-serif text-lg font-medium text-[#1C1917] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#78716C] leading-relaxed">{item.description}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Active Room Categories Preview (Only when published in Admin) */}
      {rooms.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6D3F] mb-2">
                CURATED SPACES
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl text-[#1C1917]">
                Explore rooms in the Studio
              </h2>
            </div>
            <Link
              href="/interior-studio/rooms"
              className="text-sm font-medium text-[#8C6D3F] hover:text-[#1C1917] inline-flex items-center gap-1.5"
            >
              <span>View all rooms</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.slice(0, 6).map((room) => (
              <Link
                key={room.id}
                href={`/interior-studio/design?category=${room.id}`}
                className="group bg-white border border-[#E7E3DC] hover:border-[#C5A880] rounded-2xl overflow-hidden transition-colors"
              >
                <div className="relative aspect-[4/3] bg-[#F1E9E2]">
                  {room.image?.secureUrl ? (
                    <Image
                      src={room.image.secureUrl}
                      alt={room.image.altText || room.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      quality={78}
                      className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8C6D3F]/60">
                      <Sparkles className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-lg text-[#1C1917] mb-1">{room.name}</h3>
                  <p className="text-sm text-[#78716C] line-clamp-2">{room.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Published Packages Preview (Only when active packages exist) */}
      {packages.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
          <div className="mb-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6D3F] mb-2">
              CURATED PACKAGES
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#1C1917]">
              Interior collections available for consultation
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-white border border-[#E7E3DC] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-serif text-xl text-[#1C1917] mb-2">{pkg.name}</h3>
                  <p className="text-sm text-[#78716C] leading-relaxed mb-5">{pkg.description}</p>
                </div>
                <Link
                  href="/interior-studio/start"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8C6D3F] hover:text-[#1C1917]"
                >
                  <span>Start planning</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
