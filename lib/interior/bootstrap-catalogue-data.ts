import type { DimensionUnit, MaterialCategory, PricingMethod } from './constants'

/**
 * Starter Smart Interior Studio catalogue dataset derived strictly from
 * `docs/interior-studio/asset-manifest.md` and `lib/interior/client/studio-assets.ts`.
 *
 * Rules enforced:
 * - All 24 products are conceptual design references created as DRAFT (`isPublished: false`).
 * - All 12 materials and 12 finishes are created as INACTIVE (`isActive: false`) pending review.
 * - Zero prices, pricing rules, pricing versions, discounts, GST, or warranty claims.
 * - Zero inferred HEX colour codes for finishes (`colourPalette: []` until configured by admin).
 */

export interface BootstrapRoomSeed {
  name: string
  slug: string
  description: string
  defaultDimensionUnit: DimensionUnit
  sortOrder: number
  isActive: boolean
  staticAssetId: string
  secureUrl: string
}

export interface BootstrapProductSeed {
  roomSlug: string
  name: string
  slug: string
  description: string
  pricingMethod: PricingMethod
  sortOrder: number
  isPublished: false
  isFeatured: false
  staticAssetId: string
  secureUrl: string
  altText: string
}

export interface BootstrapMaterialSeed {
  name: string
  slug: string
  category: MaterialCategory
  description: string
  sortOrder: number
  isActive: false
  staticAssetId: string
  secureUrl: string
}

export interface BootstrapFinishSeed {
  name: string
  slug: string
  description: string
  sortOrder: number
  isActive: false
  staticAssetId: string
  secureUrl: string
}

export const BOOTSTRAP_ROOMS: readonly BootstrapRoomSeed[] = [
  {
    name: 'Living Room',
    slug: 'living-room',
    description: 'Conceptual interior layouts for contemporary living lounges, TV consoles, and architectural feature walls.',
    defaultDimensionUnit: 'SQFT',
    sortOrder: 1,
    isActive: true,
    staticAssetId: 'ROOM-01',
    secureUrl: '/images/interior-studio/rooms/living-room.webp',
  },
  {
    name: 'Modular Kitchen',
    slug: 'modular-kitchen',
    description: 'Conceptual modular kitchen configurations including L-shaped, parallel galley, and island layouts.',
    defaultDimensionUnit: 'SQFT',
    sortOrder: 2,
    isActive: true,
    staticAssetId: 'ROOM-02',
    secureUrl: '/images/interior-studio/rooms/modular-kitchen.webp',
  },
  {
    name: 'Master Bedroom',
    slug: 'master-bedroom',
    description: 'Conceptual master suite designs featuring upholstered backdrops, integrated storage walls, and calm palettes.',
    defaultDimensionUnit: 'SQFT',
    sortOrder: 3,
    isActive: true,
    staticAssetId: 'ROOM-03',
    secureUrl: '/images/interior-studio/rooms/master-bedroom.webp',
  },
  {
    name: 'Bedroom',
    slug: 'bedroom',
    description: 'Conceptual secondary and guest bedroom systems balancing refined joinery with practical storage.',
    defaultDimensionUnit: 'SQFT',
    sortOrder: 4,
    isActive: true,
    staticAssetId: 'ROOM-04',
    secureUrl: '/images/interior-studio/rooms/bedroom.webp',
  },
  {
    name: 'Wardrobe',
    slug: 'wardrobe',
    description: 'Conceptual hinged, sliding, and walk-in wardrobe systems tailored to residential storage needs.',
    defaultDimensionUnit: 'SQFT',
    sortOrder: 5,
    isActive: true,
    staticAssetId: 'ROOM-05',
    secureUrl: '/images/interior-studio/rooms/wardrobe.webp',
  },
  {
    name: 'Dining Room',
    slug: 'dining-room',
    description: 'Conceptual dining spaces combining crockery consoles, wall storage, and refined architectural joinery.',
    defaultDimensionUnit: 'SQFT',
    sortOrder: 6,
    isActive: true,
    staticAssetId: 'ROOM-06',
    secureUrl: '/images/interior-studio/rooms/dining-room.webp',
  },
  {
    name: 'Bathroom',
    slug: 'bathroom',
    description: 'Conceptual bathroom vanity units, linen storage towers, and serene stone-inspired interiors.',
    defaultDimensionUnit: 'UNIT',
    sortOrder: 7,
    isActive: true,
    staticAssetId: 'ROOM-07',
    secureUrl: '/images/interior-studio/rooms/bathroom.webp',
  },
  {
    name: 'Pooja Room',
    slug: 'pooja-room',
    description: 'Conceptual contemporary wooden mandirs, wall-mounted pooja units, and serene dedicated sanctuaries.',
    defaultDimensionUnit: 'UNIT',
    sortOrder: 8,
    isActive: true,
    staticAssetId: 'ROOM-08',
    secureUrl: '/images/interior-studio/rooms/pooja-room.webp',
  },
]

export const BOOTSTRAP_PRODUCTS: readonly BootstrapProductSeed[] = [
  // Living Room (3)
  {
    roomSlug: 'living-room',
    name: 'Contemporary Luxury TV Console',
    slug: 'living-room-tv-console-01',
    description: 'Conceptual design reference: floating handleless walnut lower console with honed travertine wall panel and brass trim.',
    pricingMethod: 'PER_RFT',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-LR-01',
    secureUrl: '/images/interior-studio/products/living-room/living-room-tv-console-01.webp',
    altText: 'Conceptual design reference of a contemporary luxury TV console',
  },
  {
    roomSlug: 'living-room',
    name: 'Minimalist Feature Wall with Storage',
    slug: 'living-room-feature-wall-storage-01',
    description: 'Conceptual design reference: floor-to-ceiling matte champagne cabinetry paired with fluted walnut display niches.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-LR-02',
    secureUrl: '/images/interior-studio/products/living-room/living-room-feature-wall-storage-01.webp',
    altText: 'Conceptual design reference of a minimalist living room feature wall with storage',
  },
  {
    roomSlug: 'living-room',
    name: 'Modern Living Room Entertainment Unit',
    slug: 'living-room-entertainment-unit-01',
    description: 'Conceptual design reference: full-wall modular entertainment system with charcoal console, walnut slats, and tinted glass tower.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-LR-03',
    secureUrl: '/images/interior-studio/products/living-room/living-room-entertainment-unit-01.webp',
    altText: 'Conceptual design reference of a modern living room entertainment unit',
  },

  // Modular Kitchen (3)
  {
    roomSlug: 'modular-kitchen',
    name: 'L-Shaped Modular Kitchen',
    slug: 'modular-kitchen-l-shaped-01',
    description: 'Conceptual design reference: L-shaped modular kitchen with matte ivory upper units, walnut base cabinetry, and quartz counter.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-MK-01',
    secureUrl: '/images/interior-studio/products/modular-kitchen/modular-kitchen-l-shaped-01.webp',
    altText: 'Conceptual design reference of an L-shaped modular kitchen',
  },
  {
    roomSlug: 'modular-kitchen',
    name: 'Parallel Modular Kitchen',
    slug: 'modular-kitchen-parallel-01',
    description: 'Conceptual design reference: parallel galley kitchen with champagne matte handleless cabinetry and tall built-in appliance tower.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-MK-02',
    secureUrl: '/images/interior-studio/products/modular-kitchen/modular-kitchen-parallel-01.webp',
    altText: 'Conceptual design reference of a parallel modular kitchen',
  },
  {
    roomSlug: 'modular-kitchen',
    name: 'Island Modular Kitchen',
    slug: 'modular-kitchen-island-01',
    description: 'Conceptual design reference: spacious island modular kitchen with honed marble waterfall island and dark walnut perimeter cabinetry.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-MK-03',
    secureUrl: '/images/interior-studio/products/modular-kitchen/modular-kitchen-island-01.webp',
    altText: 'Conceptual design reference of an island modular kitchen',
  },

  // Master Bedroom (3)
  {
    roomSlug: 'master-bedroom',
    name: 'Luxury Upholstered Bed with Backdrop',
    slug: 'master-bedroom-upholstered-bed-01',
    description: 'Conceptual design reference: warm ivory upholstered king bed framed by fluted walnut wall panelling and antique brass inlays.',
    pricingMethod: 'FIXED',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-MB-01',
    secureUrl: '/images/interior-studio/products/master-bedroom/master-bedroom-upholstered-bed-01.webp',
    altText: 'Conceptual design reference of a luxury upholstered bed with backdrop',
  },
  {
    roomSlug: 'master-bedroom',
    name: 'Modern Bedroom Storage Wall',
    slug: 'master-bedroom-storage-wall-01',
    description: 'Conceptual design reference: floor-to-ceiling champagne wardrobe seamlessly integrated with floating walnut vanity and backlit mirror.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-MB-02',
    secureUrl: '/images/interior-studio/products/master-bedroom/master-bedroom-storage-wall-01.webp',
    altText: 'Conceptual design reference of a modern bedroom storage wall',
  },
  {
    roomSlug: 'master-bedroom',
    name: 'Minimalist Master Bedroom Interior',
    slug: 'master-bedroom-minimalist-interior-01',
    description: 'Conceptual design reference: calm minimalist master bedroom with walnut platform bed, lime-wash wall, and restrained brass lighting.',
    pricingMethod: 'CUSTOM_QUOTE',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-MB-03',
    secureUrl: '/images/interior-studio/products/master-bedroom/master-bedroom-minimalist-interior-01.webp',
    altText: 'Conceptual design reference of a minimalist master bedroom interior',
  },

  // Bedroom (3)
  {
    roomSlug: 'bedroom',
    name: 'Contemporary Bedroom Furniture',
    slug: 'bedroom-contemporary-furniture-01',
    description: 'Conceptual design reference: light oak queen bed with upholstered headboard, floating nightstand, and matte ivory dresser.',
    pricingMethod: 'FIXED',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-BR-01',
    secureUrl: '/images/interior-studio/products/bedroom/bedroom-contemporary-furniture-01.webp',
    altText: 'Conceptual design reference of contemporary bedroom furniture',
  },
  {
    roomSlug: 'bedroom',
    name: 'Space-Saving Bedroom Design',
    slug: 'bedroom-space-saving-design-01',
    description: 'Conceptual design reference: compact bedroom layout with under-bed storage drawers, overhead ivory cabinets, and window study desk.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-BR-02',
    secureUrl: '/images/interior-studio/products/bedroom/bedroom-space-saving-design-01.webp',
    altText: 'Conceptual design reference of a space-saving bedroom design',
  },
  {
    roomSlug: 'bedroom',
    name: 'Modern Bedroom Storage System',
    slug: 'bedroom-storage-system-01',
    description: 'Conceptual design reference: wall-to-wall modular matte beige storage cabinetry with loft units and recessed oak study niche.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-BR-03',
    secureUrl: '/images/interior-studio/products/bedroom/bedroom-storage-system-01.webp',
    altText: 'Conceptual design reference of a modern bedroom storage system',
  },

  // Wardrobe (3)
  {
    roomSlug: 'wardrobe',
    name: 'Hinged Wardrobe Design',
    slug: 'wardrobe-hinged-design-01',
    description: 'Conceptual design reference: floor-to-ceiling matte ivory hinged wardrobe with long antique brass handles and walnut corner shelves.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-WR-01',
    secureUrl: '/images/interior-studio/products/wardrobe/wardrobe-hinged-design-01.webp',
    altText: 'Conceptual design reference of a hinged wardrobe design',
  },
  {
    roomSlug: 'wardrobe',
    name: 'Sliding Wardrobe Design',
    slug: 'wardrobe-sliding-design-01',
    description: 'Conceptual design reference: wide sliding wardrobe pairing matte champagne panels, walnut horizontal inlay, and charcoal tracks.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-WR-02',
    secureUrl: '/images/interior-studio/products/wardrobe/wardrobe-sliding-design-01.webp',
    altText: 'Conceptual design reference of a sliding wardrobe design',
  },
  {
    roomSlug: 'wardrobe',
    name: 'Walk-In Wardrobe Concept',
    slug: 'wardrobe-walk-in-concept-01',
    description: 'Conceptual design reference: L-shaped dark walnut and bronze-tinted glass walk-in wardrobe with central glass-top island dresser.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-WR-03',
    secureUrl: '/images/interior-studio/products/wardrobe/wardrobe-walk-in-concept-01.webp',
    altText: 'Conceptual design reference of a walk-in wardrobe concept',
  },

  // Dining Room (3)
  {
    roomSlug: 'dining-room',
    name: 'Modern Dining Unit',
    slug: 'dining-room-modern-unit-01',
    description: 'Conceptual design reference: low walnut credenza with beige marble top and fluted glass upper display cabinets in brass frames.',
    pricingMethod: 'PER_RFT',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-DR-01',
    secureUrl: '/images/interior-studio/products/dining-room/dining-room-modern-unit-01.webp',
    altText: 'Conceptual design reference of a modern dining crockery unit',
  },
  {
    roomSlug: 'dining-room',
    name: 'Dining Wall Storage',
    slug: 'dining-room-wall-storage-01',
    description: 'Conceptual design reference: floor-to-ceiling matte champagne cabinets framing a recessed walnut serving counter and stone backsplash.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-DR-02',
    secureUrl: '/images/interior-studio/products/dining-room/dining-room-wall-storage-01.webp',
    altText: 'Conceptual design reference of a dining room wall storage system',
  },
  {
    roomSlug: 'dining-room',
    name: 'Contemporary Dining Interior',
    slug: 'dining-room-contemporary-interior-01',
    description: 'Conceptual design reference: full dining room setting with dark walnut and travertine table, upholstered seating, and brass sconces.',
    pricingMethod: 'CUSTOM_QUOTE',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-DR-03',
    secureUrl: '/images/interior-studio/products/dining-room/dining-room-contemporary-interior-01.webp',
    altText: 'Conceptual design reference of a contemporary dining room interior',
  },

  // Bathroom (3)
  {
    roomSlug: 'bathroom',
    name: 'Modern Vanity Unit',
    slug: 'bathroom-modern-vanity-01',
    description: 'Conceptual design reference: floating fluted walnut double-drawer vanity with beige quartz counter, vessel basin, and oval mirror.',
    pricingMethod: 'PER_UNIT',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-BA-01',
    secureUrl: '/images/interior-studio/products/bathroom/bathroom-modern-vanity-01.webp',
    altText: 'Conceptual design reference of a modern bathroom vanity unit',
  },
  {
    roomSlug: 'bathroom',
    name: 'Luxury Bathroom Storage',
    slug: 'bathroom-luxury-storage-01',
    description: 'Conceptual design reference: full-height waterproof champagne linen tower cabinet paired with illuminated stone towel niches.',
    pricingMethod: 'PER_SQFT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-BA-02',
    secureUrl: '/images/interior-studio/products/bathroom/bathroom-luxury-storage-01.webp',
    altText: 'Conceptual design reference of luxury bathroom storage cabinetry',
  },
  {
    roomSlug: 'bathroom',
    name: 'Contemporary Bathroom Interior',
    slug: 'bathroom-contemporary-interior-01',
    description: 'Conceptual design reference: complete spa bathroom interior with travertine walls, freestanding soaking tub, and walnut vanity.',
    pricingMethod: 'CUSTOM_QUOTE',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-BA-03',
    secureUrl: '/images/interior-studio/products/bathroom/bathroom-contemporary-interior-01.webp',
    altText: 'Conceptual design reference of a contemporary bathroom interior',
  },

  // Pooja Room (3)
  {
    roomSlug: 'pooja-room',
    name: 'Contemporary Wooden Mandir',
    slug: 'pooja-room-wooden-mandir-01',
    description: 'Conceptual design reference: teak and walnut vertical-slatted mandir unit with honed marble platform and backlit brass jaali.',
    pricingMethod: 'PER_UNIT',
    sortOrder: 1,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-PR-01',
    secureUrl: '/images/interior-studio/products/pooja-room/pooja-room-wooden-mandir-01.webp',
    altText: 'Conceptual design reference of a contemporary wooden mandir',
  },
  {
    roomSlug: 'pooja-room',
    name: 'Wall-Mounted Pooja Unit',
    slug: 'pooja-room-wall-mounted-unit-01',
    description: 'Conceptual design reference: floating matte ivory and natural oak pooja unit with compact drawers and warm backlit wooden backdrop.',
    pricingMethod: 'PER_UNIT',
    sortOrder: 2,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-PR-02',
    secureUrl: '/images/interior-studio/products/pooja-room/pooja-room-wall-mounted-unit-01.webp',
    altText: 'Conceptual design reference of a wall-mounted pooja unit',
  },
  {
    roomSlug: 'pooja-room',
    name: 'Premium Pooja Room Interior',
    slug: 'pooja-room-premium-interior-01',
    description: 'Conceptual design reference: dedicated pooja sanctuary with backlit white onyx panel, fluted walnut archways, and tiered altar.',
    pricingMethod: 'CUSTOM_QUOTE',
    sortOrder: 3,
    isPublished: false,
    isFeatured: false,
    staticAssetId: 'PROD-PR-03',
    secureUrl: '/images/interior-studio/products/pooja-room/pooja-room-premium-interior-01.webp',
    altText: 'Conceptual design reference of a premium pooja room interior',
  },
]

export const BOOTSTRAP_MATERIALS: readonly BootstrapMaterialSeed[] = [
  { name: 'Natural Walnut Wood', slug: 'natural-walnut-wood', category: 'CORE', description: 'Conceptual material reference: warm brown natural walnut wood veneer.', sortOrder: 1, isActive: false, staticAssetId: 'MAT-01', secureUrl: '/images/interior-studio/materials/natural-walnut-wood.webp' },
  { name: 'Light Oak Wood', slug: 'light-oak-wood', category: 'CORE', description: 'Conceptual material reference: pale honey-beige European oak wood veneer.', sortOrder: 2, isActive: false, staticAssetId: 'MAT-02', secureUrl: '/images/interior-studio/materials/light-oak-wood.webp' },
  { name: 'Dark Walnut Veneer', slug: 'dark-walnut-veneer', category: 'SURFACE', description: 'Conceptual material reference: dark smoked architectural walnut veneer.', sortOrder: 3, isActive: false, staticAssetId: 'MAT-03', secureUrl: '/images/interior-studio/materials/dark-walnut-veneer.webp' },
  { name: 'Matte Ivory Laminate', slug: 'matte-ivory-laminate', category: 'SURFACE', description: 'Conceptual material reference: ultra-matte warm ivory architectural laminate.', sortOrder: 4, isActive: false, staticAssetId: 'MAT-04', secureUrl: '/images/interior-studio/materials/matte-ivory-laminate.webp' },
  { name: 'Warm Beige Laminate', slug: 'warm-beige-laminate', category: 'SURFACE', description: 'Conceptual material reference: satin-matte champagne beige architectural laminate.', sortOrder: 5, isActive: false, staticAssetId: 'MAT-05', secureUrl: '/images/interior-studio/materials/warm-beige-laminate.webp' },
  { name: 'Charcoal Matte Finish', slug: 'charcoal-matte-finish', category: 'SURFACE', description: 'Conceptual material reference: deep charcoal super-matte architectural surface.', sortOrder: 6, isActive: false, staticAssetId: 'MAT-06', secureUrl: '/images/interior-studio/materials/charcoal-matte-finish.webp' },
  { name: 'White Marble', slug: 'white-marble', category: 'STONE', description: 'Conceptual material reference: honed white marble with subtle grey veining.', sortOrder: 7, isActive: false, staticAssetId: 'MAT-07', secureUrl: '/images/interior-studio/materials/white-marble.webp' },
  { name: 'Beige Marble', slug: 'beige-marble', category: 'STONE', description: 'Conceptual material reference: honed warm champagne beige travertine marble.', sortOrder: 8, isActive: false, staticAssetId: 'MAT-08', secureUrl: '/images/interior-studio/materials/beige-marble.webp' },
  { name: 'Grey Stone', slug: 'grey-stone', category: 'STONE', description: 'Conceptual material reference: honed warm grey architectural limestone.', sortOrder: 9, isActive: false, staticAssetId: 'MAT-09', secureUrl: '/images/interior-studio/materials/grey-stone.webp' },
  { name: 'Quartz Surface', slug: 'quartz-surface', category: 'STONE', description: 'Conceptual material reference: engineered warm ivory quartz countertop surface.', sortOrder: 10, isActive: false, staticAssetId: 'MAT-10', secureUrl: '/images/interior-studio/materials/quartz-surface.webp' },
  { name: 'Natural Wood Grain', slug: 'natural-wood-grain', category: 'CORE', description: 'Conceptual material reference: golden-amber natural architectural wood grain.', sortOrder: 11, isActive: false, staticAssetId: 'MAT-11', secureUrl: '/images/interior-studio/materials/natural-wood-grain.webp' },
  { name: 'Neutral Textured Surface', slug: 'neutral-textured-surface', category: 'SURFACE', description: 'Conceptual material reference: warm sand lime-wash textured architectural surface.', sortOrder: 12, isActive: false, staticAssetId: 'MAT-12', secureUrl: '/images/interior-studio/materials/neutral-textured-surface.webp' },
]

export const BOOTSTRAP_FINISHES: readonly BootstrapFinishSeed[] = [
  { name: 'Matte Ivory', slug: 'matte-ivory', description: 'Conceptual finish reference: silky matte ivory PU cabinet lacquer.', sortOrder: 1, isActive: false, staticAssetId: 'FIN-01', secureUrl: '/images/interior-studio/finishes/matte-ivory.webp' },
  { name: 'Champagne Beige', slug: 'champagne-beige', description: 'Conceptual finish reference: velvety champagne beige matte PU lacquer.', sortOrder: 2, isActive: false, staticAssetId: 'FIN-02', secureUrl: '/images/interior-studio/finishes/champagne-beige.webp' },
  { name: 'Warm Taupe', slug: 'warm-taupe', description: 'Conceptual finish reference: muted earthy warm taupe matte PU finish.', sortOrder: 3, isActive: false, staticAssetId: 'FIN-03', secureUrl: '/images/interior-studio/finishes/warm-taupe.webp' },
  { name: 'Walnut Brown', slug: 'walnut-brown', description: 'Conceptual finish reference: rich warm walnut brown satin-matte lacquer.', sortOrder: 4, isActive: false, staticAssetId: 'FIN-04', secureUrl: '/images/interior-studio/finishes/walnut-brown.webp' },
  { name: 'Natural Oak', slug: 'natural-oak', description: 'Conceptual finish reference: warm natural oak matte stain finish.', sortOrder: 5, isActive: false, staticAssetId: 'FIN-05', secureUrl: '/images/interior-studio/finishes/natural-oak.webp' },
  { name: 'Charcoal', slug: 'charcoal', description: 'Conceptual finish reference: deep charcoal super-matte PU cabinet finish.', sortOrder: 6, isActive: false, staticAssetId: 'FIN-06', secureUrl: '/images/interior-studio/finishes/charcoal.webp' },
  { name: 'Soft Grey', slug: 'soft-grey', description: 'Conceptual finish reference: calm architectural soft warm grey matte PU finish.', sortOrder: 7, isActive: false, staticAssetId: 'FIN-07', secureUrl: '/images/interior-studio/finishes/soft-grey.webp' },
  { name: 'Sage Green', slug: 'sage-green', description: 'Conceptual finish reference: muted botanical sage green matte PU lacquer.', sortOrder: 8, isActive: false, staticAssetId: 'FIN-08', secureUrl: '/images/interior-studio/finishes/sage-green.webp' },
  { name: 'Sandstone', slug: 'sandstone', description: 'Conceptual finish reference: earthy warm sandstone matte architectural finish.', sortOrder: 9, isActive: false, staticAssetId: 'FIN-09', secureUrl: '/images/interior-studio/finishes/sandstone.webp' },
  { name: 'Warm White', slug: 'warm-white', description: 'Conceptual finish reference: warm alabaster white satin-matte PU lacquer.', sortOrder: 10, isActive: false, staticAssetId: 'FIN-10', secureUrl: '/images/interior-studio/finishes/warm-white.webp' },
  { name: 'Muted Olive', slug: 'muted-olive', description: 'Conceptual finish reference: desaturated earthy olive matte PU lacquer.', sortOrder: 11, isActive: false, staticAssetId: 'FIN-11', secureUrl: '/images/interior-studio/finishes/muted-olive.webp' },
  { name: 'Deep Espresso', slug: 'deep-espresso', description: 'Conceptual finish reference: dark-roast deep espresso satin-matte PU lacquer.', sortOrder: 12, isActive: false, staticAssetId: 'FIN-12', secureUrl: '/images/interior-studio/finishes/deep-espresso.webp' },
]
