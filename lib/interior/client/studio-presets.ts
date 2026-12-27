import { Briefcase, Building2, Home, Landmark, Layers } from 'lucide-react'
import type { PropertyType } from './types'

export const PROPERTY_ICONS: Record<PropertyType, typeof Building2> = {
  APARTMENT: Building2,
  VILLA: Home,
  PENTHOUSE: Landmark,
  INDEPENDENT_FLOOR: Layers,
  OFFICE: Briefcase,
}

export const STUDIO_INPUT_CLASS =
  'w-full rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] px-4 py-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:border-[#C5A880] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#C5A880]/15'

/** Lightweight subset of static studio visuals used on the homepage hub (avoids bundling the full 58-asset admin manifest). */
export const HUB_HERO_VISUAL = {
  id: 'HERO-02',
  label: 'Open Living',
  plate: '01',
  src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385112/green-and-young/interior-studio/hero/studio-hero-02.webp',
  alt: 'Open-plan living lounge with fluted walnut feature wall, brass sconces, and stone dining area',
} as const

export const HUB_ROOM_THUMBNAILS = [
  {
    id: 'ROOM-01',
    label: 'Living',
    plate: '02',
    src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/living-room.webp',
    alt: 'Contemporary Indian living room with ivory linen sectional and walnut TV wall',
  },
  {
    id: 'ROOM-02',
    label: 'Kitchen',
    plate: '03',
    src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/modular-kitchen.webp',
    alt: 'Champagne beige and walnut handleless modular kitchen with quartz island',
  },
  {
    id: 'ROOM-03',
    label: 'Master',
    plate: '04',
    src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/master-bedroom.webp',
    alt: 'Champagne beige upholstered king bed with fluted walnut panelled headboard wall',
  },
  {
    id: 'ROOM-04',
    label: 'Bedroom',
    plate: '05',
    src: 'https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/bedroom.webp',
    alt: 'Secondary bedroom with light oak platform bed and matte beige built-in wardrobe',
  },
] as const
