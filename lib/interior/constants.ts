export const INTERIOR_COLLECTIONS = {
  ROOM_CATEGORIES: 'interior_room_categories',
  PRODUCTS: 'interior_products',
  PRODUCT_IMAGES: 'interior_product_images',
  MATERIALS: 'interior_materials',
  FINISHES: 'interior_finishes',
  PRODUCT_OPTIONS: 'interior_product_options',
  PRICING_VERSIONS: 'interior_pricing_versions',
  PRICING_RULES: 'interior_pricing_rules',
  PACKAGES: 'interior_packages',
  PACKAGE_INCLUSIONS: 'interior_package_inclusions',
  CUSTOMER_PROJECTS: 'interior_customer_projects',
  PROJECT_ROOMS: 'interior_project_rooms',
  PROJECT_SELECTIONS: 'interior_project_selections',
  QUOTATION_REQUESTS: 'interior_quotation_requests',
  PROJECT_ATTACHMENTS: 'interior_project_attachments',
  AUDIT_LOGS: 'interior_audit_logs',
} as const

export type InteriorCollectionName =
  (typeof INTERIOR_COLLECTIONS)[keyof typeof INTERIOR_COLLECTIONS]

export const MONEY_CURRENCY = 'INR' as const

export const PRICING_METHODS = [
  'FIXED',
  'PER_SQFT',
  'PER_RFT',
  'PER_UNIT',
  'CUSTOM_QUOTE',
] as const
export type PricingMethod = (typeof PRICING_METHODS)[number]

export const PRICING_VERSION_STATUSES = [
  'DRAFT',
  'APPROVED',
  'PUBLISHED',
  'SUPERSEDED',
] as const
export type PricingVersionStatus = (typeof PRICING_VERSION_STATUSES)[number]

export const PRICING_RULE_STATUSES = ['DRAFT', 'APPROVED', 'ARCHIVED'] as const
export type PricingRuleStatus = (typeof PRICING_RULE_STATUSES)[number]

export const ADJUSTMENT_TYPES = ['FLAT', 'PER_UNIT', 'PERCENTAGE'] as const
export type AdjustmentType = (typeof ADJUSTMENT_TYPES)[number]

export const MATERIAL_CATEGORIES = [
  'CORE',
  'SURFACE',
  'HARDWARE',
  'STONE',
  'GLASS',
  'FABRIC',
] as const
export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number]

export const PRODUCT_TIERS = ['ESSENTIAL', 'PREMIUM', 'LUXURY'] as const
export type ProductTier = (typeof PRODUCT_TIERS)[number]

export const OPTION_TYPES = ['SINGLE', 'MULTI'] as const
export type OptionType = (typeof OPTION_TYPES)[number]

export const DIMENSION_UNITS = ['SQFT', 'RFT', 'UNIT'] as const
export type DimensionUnit = (typeof DIMENSION_UNITS)[number]

export const PROJECT_OWNER_TYPES = ['GUEST', 'USER'] as const
export type ProjectOwnerType = (typeof PROJECT_OWNER_TYPES)[number]

export const PROJECT_STATUSES = [
  'DRAFT',
  'ESTIMATED',
  'QUOTATION_SUBMITTED',
  'ARCHIVED',
] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

export const PROPERTY_TYPES = [
  'APARTMENT',
  'VILLA',
  'PENTHOUSE',
  'INDEPENDENT_FLOOR',
  'OFFICE',
] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const BHK_CONFIGS = [
  '1BHK',
  '2BHK',
  '3BHK',
  '4BHK',
  '5BHK_PLUS',
  'CUSTOM',
] as const
export type BhkConfig = (typeof BHK_CONFIGS)[number]

export const QUOTATION_STATUSES = [
  'NEW',
  'CONTACTED',
  'SITE_VISIT_SCHEDULED',
  'QUOTED',
  'WON',
  'LOST',
] as const
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number]

export const CONTACT_METHODS = ['WHATSAPP', 'CALL', 'EMAIL'] as const
export type ContactMethod = (typeof CONTACT_METHODS)[number]

export const ATTACHMENT_RESOURCE_TYPES = ['IMAGE', 'RAW', 'PDF'] as const
export type AttachmentResourceType = (typeof ATTACHMENT_RESOURCE_TYPES)[number]

export const IMAGE_STORAGE_PROVIDERS = ['CLOUDINARY', 'LOCAL_STATIC'] as const
export type ImageStorageProvider = (typeof IMAGE_STORAGE_PROVIDERS)[number]

export const AUDIT_ENTITY_TYPES = [
  'ROOM_CATEGORY',
  'PRODUCT',
  'PRODUCT_IMAGE',
  'MATERIAL',
  'FINISH',
  'PRODUCT_OPTION',
  'PRICING_VERSION',
  'PRICING_RULE',
  'INTERIOR_PACKAGE',
  'PACKAGE_INCLUSION',
  'CUSTOMER_PROJECT',
  'QUOTATION_REQUEST',
  'PROJECT_ATTACHMENT',
] as const
export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number]
