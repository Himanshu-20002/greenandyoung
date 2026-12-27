/**
 * Centralized visual asset registry for Green & Young — Smart Interior Studio.
 * All images are AI-generated architectural design concepts (not completed client installations).
 */

export interface StudioVisualAsset {
  id: string
  slug: string
  src: string
  width: number
  height: number
  alt: string
}

export const STUDIO_HERO_ASSETS: readonly StudioVisualAsset[] = [
  {
    "id": "HERO-01",
    "slug": "studio-hero-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385112/green-and-young/interior-studio/hero/studio-hero-01.webp",
    "width": 1920,
    "height": 1080,
    "alt": "Contemporary open-plan living, dining, and walnut kitchen with left negative space for editorial typography"
  },
  {
    "id": "HERO-02",
    "slug": "studio-hero-02",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385112/green-and-young/interior-studio/hero/studio-hero-02.webp",
    "width": 1920,
    "height": 1080,
    "alt": "Open-plan living lounge with fluted walnut feature wall, brass sconces, and stone dining area"
  }
]

export const STUDIO_ROOM_COVER_ASSETS: readonly StudioVisualAsset[] = [
  {
    "id": "ROOM-01",
    "slug": "living-room",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/living-room.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Contemporary Indian living room with ivory linen sectional, travertine table, and walnut TV wall"
  },
  {
    "id": "ROOM-02",
    "slug": "modular-kitchen",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/modular-kitchen.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Champagne beige and walnut handleless modular kitchen with white-veined quartz waterfall island"
  },
  {
    "id": "ROOM-03",
    "slug": "master-bedroom",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/master-bedroom.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Champagne beige upholstered king bed with fluted walnut and ivory panelled headboard wall"
  },
  {
    "id": "ROOM-04",
    "slug": "bedroom",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/bedroom.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Secondary bedroom with light oak platform bed, matte beige built-in wardrobe, and study desk nook"
  },
  {
    "id": "ROOM-05",
    "slug": "wardrobe",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/wardrobe.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Full-height tinted fluted glass and matte champagne beige wardrobe with warm interior LED lighting"
  },
  {
    "id": "ROOM-06",
    "slug": "dining-room",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/dining-room.webp",
    "width": 1600,
    "height": 1200,
    "alt": "6-seater honed beige marble dining table, sculpted walnut chairs, and matte ivory crockery sideboard"
  },
  {
    "id": "ROOM-07",
    "slug": "bathroom",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385118/green-and-young/interior-studio/rooms/bathroom.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floating walnut vanity with travertine top, backlit mirror, brushed brass faucet, and glass walk-in shower"
  },
  {
    "id": "ROOM-08",
    "slug": "pooja-room",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385119/green-and-young/interior-studio/rooms/pooja-room.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Natural walnut and matte ivory mandir cabinet with backlit CNC brass jaali and white marble platform"
  }
]

export const STUDIO_PRODUCT_CONCEPT_ASSETS: readonly StudioVisualAsset[] = [
  {
    "id": "PROD-LR-01",
    "slug": "living-room-tv-console-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/living-room/living-room-tv-console-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floating handleless walnut TV console with honed travertine backdrop and brass trim"
  },
  {
    "id": "PROD-LR-02",
    "slug": "living-room-feature-wall-storage-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/living-room/living-room-feature-wall-storage-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floor-to-ceiling matte champagne cabinetry with fluted walnut display niches"
  },
  {
    "id": "PROD-LR-03",
    "slug": "living-room-entertainment-unit-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/living-room/living-room-entertainment-unit-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Full-wall modular entertainment unit with charcoal console, walnut slats, and tinted glass tower"
  },
  {
    "id": "PROD-MK-01",
    "slug": "modular-kitchen-l-shaped-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/modular-kitchen/modular-kitchen-l-shaped-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "L-shaped modular kitchen with matte ivory uppers, walnut base units, and white quartz countertop"
  },
  {
    "id": "PROD-MK-02",
    "slug": "modular-kitchen-parallel-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/modular-kitchen/modular-kitchen-parallel-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Parallel galley modular kitchen in champagne beige matte finish with tall built-in oven tower"
  },
  {
    "id": "PROD-MK-03",
    "slug": "modular-kitchen-island-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/modular-kitchen/modular-kitchen-island-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Island modular kitchen with honed marble waterfall island, dark walnut cabinetry, and brass pendant"
  },
  {
    "id": "PROD-MB-01",
    "slug": "master-bedroom-upholstered-bed-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/master-bedroom/master-bedroom-upholstered-bed-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Warm ivory upholstered king bed against fluted walnut backdrop with antique brass inlays"
  },
  {
    "id": "PROD-MB-02",
    "slug": "master-bedroom-storage-wall-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/master-bedroom/master-bedroom-storage-wall-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floor-to-ceiling champagne beige wardrobe integrated with floating walnut dresser and arched mirror"
  },
  {
    "id": "PROD-MB-03",
    "slug": "master-bedroom-minimalist-interior-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/master-bedroom/master-bedroom-minimalist-interior-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Low-profile walnut platform bed against warm ivory lime-wash wall with brass sconces"
  },
  {
    "id": "PROD-BR-01",
    "slug": "bedroom-contemporary-furniture-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/products/bedroom/bedroom-contemporary-furniture-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Light oak queen bed with beige headboard, floating nightstand, and matte ivory dresser"
  },
  {
    "id": "PROD-BR-02",
    "slug": "bedroom-space-saving-design-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/products/bedroom/bedroom-space-saving-design-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Oak storage bed with under-bed drawers, overhead matte ivory cabinets, and window study desk"
  },
  {
    "id": "PROD-BR-03",
    "slug": "bedroom-storage-system-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/products/bedroom/bedroom-storage-system-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Wall-to-wall matte beige modular storage with loft compartments and recessed oak study niche"
  },
  {
    "id": "PROD-WR-01",
    "slug": "wardrobe-hinged-design-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385118/green-and-young/interior-studio/products/wardrobe/wardrobe-hinged-design-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floor-to-ceiling matte ivory hinged wardrobe with long antique brass handles and walnut corner shelves"
  },
  {
    "id": "PROD-WR-02",
    "slug": "wardrobe-sliding-design-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385118/green-and-young/interior-studio/products/wardrobe/wardrobe-sliding-design-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Wide sliding wardrobe combining matte champagne panels, walnut horizontal inlay, and charcoal tracks"
  },
  {
    "id": "PROD-WR-03",
    "slug": "wardrobe-walk-in-concept-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385118/green-and-young/interior-studio/products/wardrobe/wardrobe-walk-in-concept-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "L-shaped dark walnut and bronze-tinted glass walk-in wardrobe with central glass-top jewelry island"
  },
  {
    "id": "PROD-DR-01",
    "slug": "dining-room-modern-unit-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/dining-room/dining-room-modern-unit-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Low walnut credenza with beige marble top and fluted glass upper crockery display in brass frames"
  },
  {
    "id": "PROD-DR-02",
    "slug": "dining-room-wall-storage-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/dining-room/dining-room-wall-storage-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floor-to-ceiling matte champagne cabinets framing a recessed walnut serving counter and travertine backsplash"
  },
  {
    "id": "PROD-DR-03",
    "slug": "dining-room-contemporary-interior-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385116/green-and-young/interior-studio/products/dining-room/dining-room-contemporary-interior-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "8-seater dark walnut and travertine dining table with cream upholstered chairs and brass sconces"
  },
  {
    "id": "PROD-BA-01",
    "slug": "bathroom-modern-vanity-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/products/bathroom/bathroom-modern-vanity-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floating fluted walnut double-drawer vanity with beige quartz top, ceramic basin, and oval backlit mirror"
  },
  {
    "id": "PROD-BA-02",
    "slug": "bathroom-luxury-storage-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/products/bathroom/bathroom-luxury-storage-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Full-height champagne beige waterproof linen tower cabinet beside walnut vanity and stone towel niches"
  },
  {
    "id": "PROD-BA-03",
    "slug": "bathroom-contemporary-interior-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/products/bathroom/bathroom-contemporary-interior-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Freestanding soaking tub against travertine walls with walnut double vanity and frameless glass shower"
  },
  {
    "id": "PROD-PR-01",
    "slug": "pooja-room-wooden-mandir-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/pooja-room/pooja-room-wooden-mandir-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Teak and walnut slatted mandir with honed white marble platform, brass bells, and backlit CNC jaali"
  },
  {
    "id": "PROD-PR-02",
    "slug": "pooja-room-wall-mounted-unit-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/pooja-room/pooja-room-wall-mounted-unit-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Floating matte ivory and light oak pooja unit with two drawers and warm backlit carved backdrop"
  },
  {
    "id": "PROD-PR-03",
    "slug": "pooja-room-premium-interior-01",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385117/green-and-young/interior-studio/products/pooja-room/pooja-room-premium-interior-01.webp",
    "width": 1600,
    "height": 1200,
    "alt": "Dedicated pooja sanctuary with backlit white onyx marble panel, fluted walnut archways, and tiered altar"
  }
]

export const STUDIO_MATERIAL_SWATCH_ASSETS: readonly StudioVisualAsset[] = [
  {
    "id": "MAT-01",
    "slug": "natural-walnut-wood",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385114/green-and-young/interior-studio/materials/natural-walnut-wood.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of natural warm brown walnut wood veneer with fine straight grain"
  },
  {
    "id": "MAT-02",
    "slug": "light-oak-wood",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385113/green-and-young/interior-studio/materials/light-oak-wood.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of pale honey-beige European oak veneer with satin matte grain"
  },
  {
    "id": "MAT-03",
    "slug": "dark-walnut-veneer",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385113/green-and-young/interior-studio/materials/dark-walnut-veneer.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of dark smoked espresso-brown architectural walnut veneer"
  },
  {
    "id": "MAT-04",
    "slug": "matte-ivory-laminate",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385113/green-and-young/interior-studio/materials/matte-ivory-laminate.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of ultra-matte warm ivory anti-fingerprint architectural laminate"
  },
  {
    "id": "MAT-05",
    "slug": "warm-beige-laminate",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385114/green-and-young/interior-studio/materials/warm-beige-laminate.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of warm champagne beige satin-matte architectural laminate"
  },
  {
    "id": "MAT-06",
    "slug": "charcoal-matte-finish",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385113/green-and-young/interior-studio/materials/charcoal-matte-finish.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of deep stone-charcoal super-matte anti-fingerprint laminate"
  },
  {
    "id": "MAT-07",
    "slug": "white-marble",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385115/green-and-young/interior-studio/materials/white-marble.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of honed Italian Statuario warm white marble with delicate grey veining"
  },
  {
    "id": "MAT-08",
    "slug": "beige-marble",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385113/green-and-young/interior-studio/materials/beige-marble.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of honed Crema Marfil / travertine warm beige marble"
  },
  {
    "id": "MAT-09",
    "slug": "grey-stone",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385113/green-and-young/interior-studio/materials/grey-stone.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of honed warm grey architectural limestone with subtle mineral speckles"
  },
  {
    "id": "MAT-10",
    "slug": "quartz-surface",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385114/green-and-young/interior-studio/materials/quartz-surface.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of engineered warm ivory quartz countertop with soft whisper veining"
  },
  {
    "id": "MAT-11",
    "slug": "natural-wood-grain",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385114/green-and-young/interior-studio/materials/natural-wood-grain.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of natural golden-amber Burmese teak architectural wood grain"
  },
  {
    "id": "MAT-12",
    "slug": "neutral-textured-surface",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385114/green-and-young/interior-studio/materials/neutral-textured-surface.webp",
    "width": 800,
    "height": 800,
    "alt": "Macro swatch of warm sand lime-wash textured artisanal architectural plaster"
  }
]

export const STUDIO_FINISH_SWATCH_ASSETS: readonly StudioVisualAsset[] = [
  {
    "id": "FIN-01",
    "slug": "matte-ivory",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385110/green-and-young/interior-studio/finishes/matte-ivory.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform silky matte ivory PU cabinet lacquer swatch"
  },
  {
    "id": "FIN-02",
    "slug": "champagne-beige",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385110/green-and-young/interior-studio/finishes/champagne-beige.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform velvety champagne beige matte PU lacquer swatch"
  },
  {
    "id": "FIN-03",
    "slug": "warm-taupe",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385112/green-and-young/interior-studio/finishes/warm-taupe.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform earthy muted warm taupe matte PU finish swatch"
  },
  {
    "id": "FIN-04",
    "slug": "walnut-brown",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385112/green-and-young/interior-studio/finishes/walnut-brown.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform rich warm walnut brown satin-matte lacquer finish swatch"
  },
  {
    "id": "FIN-05",
    "slug": "natural-oak",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385111/green-and-young/interior-studio/finishes/natural-oak.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform soft warm natural oak matte stain finish swatch"
  },
  {
    "id": "FIN-06",
    "slug": "charcoal",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385110/green-and-young/interior-studio/finishes/charcoal.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform velvety deep charcoal super-matte PU cabinet finish swatch"
  },
  {
    "id": "FIN-07",
    "slug": "soft-grey",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385111/green-and-young/interior-studio/finishes/soft-grey.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform calm architectural soft warm grey matte PU swatch"
  },
  {
    "id": "FIN-08",
    "slug": "sage-green",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385111/green-and-young/interior-studio/finishes/sage-green.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform muted botanical sage-grey green matte PU lacquer swatch"
  },
  {
    "id": "FIN-09",
    "slug": "sandstone",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385111/green-and-young/interior-studio/finishes/sandstone.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform warm earthy sandstone matte architectural finish swatch"
  },
  {
    "id": "FIN-10",
    "slug": "warm-white",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385112/green-and-young/interior-studio/finishes/warm-white.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform warm alabaster white satin-matte PU cabinet finish swatch"
  },
  {
    "id": "FIN-11",
    "slug": "muted-olive",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385111/green-and-young/interior-studio/finishes/muted-olive.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform desaturated earthy olive-moss matte PU lacquer swatch"
  },
  {
    "id": "FIN-12",
    "slug": "deep-espresso",
    "src": "https://res.cloudinary.com/dnmebxa5g/image/upload/f_auto,q_auto/v1798385110/green-and-young/interior-studio/finishes/deep-espresso.webp",
    "width": 800,
    "height": 800,
    "alt": "Uniform dark-roast deep espresso satin-matte PU cabinet finish swatch"
  }
]

export const ALL_STUDIO_VISUAL_ASSETS: readonly StudioVisualAsset[] = [
  ...STUDIO_HERO_ASSETS,
  ...STUDIO_ROOM_COVER_ASSETS,
  ...STUDIO_PRODUCT_CONCEPT_ASSETS,
  ...STUDIO_MATERIAL_SWATCH_ASSETS,
  ...STUDIO_FINISH_SWATCH_ASSETS,
]

export function getRoomCoverAssetBySlug(slug: string): StudioVisualAsset | null {
  return STUDIO_ROOM_COVER_ASSETS.find((item) => item.slug === slug) ?? null
}
