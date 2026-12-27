import type {
  BhkConfig,
  ContactMethod,
  DimensionUnit,
  MaterialCategory,
  OptionType,
  PricingMethod,
  PricingRuleStatus,
  PricingVersionStatus,
  ProductTier,
  ProjectStatus,
  PropertyType,
  QuotationStatus,
} from '@/lib/interior/constants'
import type {
  ColourSwatch,
  DimensionConstraints,
  ImageMetadata,
  PricingAdjustmentMeta,
  PropertyDetails,
  RoomDimensions,
} from '@/lib/interior/types'
import type {
  LineItemEstimateResult,
  ProjectEstimateResult,
} from '@/lib/interior/pricing-engine'

export type {
  BhkConfig,
  ColourSwatch,
  ContactMethod,
  DimensionConstraints,
  DimensionUnit,
  ImageMetadata,
  LineItemEstimateResult,
  MaterialCategory,
  OptionType,
  PricingAdjustmentMeta,
  PricingMethod,
  PricingRuleStatus,
  PricingVersionStatus,
  ProductTier,
  ProjectEstimateResult,
  ProjectStatus,
  PropertyDetails,
  PropertyType,
  QuotationStatus,
  RoomDimensions,
}

export interface ApiMeta {
  total?: number
  page?: number
  limit?: number
  totalPages?: number
}

export interface PublicRoomCategory {
  id: string
  name: string
  slug: string
  description: string
  image: ImageMetadata | null
  defaultDimensionUnit: DimensionUnit
  sortOrder: number
  publishedProductCount?: number
}

export interface PublicProductPricingSummary {
  status: 'PRICED' | 'QUOTATION_REQUIRED'
  pricingMethod: PricingMethod
  ratePaise: number | null
  minChargePaise: number | null
  unitLabel: string | null
  currency: 'INR'
  pricingVersionNumber: number | null
}

export interface PublicProductSummary {
  id: string
  roomCategoryId: string
  name: string
  slug: string
  sku: string | null
  tier: ProductTier | null
  description: string
  pricingMethod: PricingMethod
  dimensionConstraints: DimensionConstraints | null
  isFeatured: boolean
  sortOrder: number
  primaryImage: {
    secureUrl: string
    altText: string
    storageProvider?: string
    cloudinaryPublicId: string | null
    staticAssetId?: string | null
  } | null
  pricing: PublicProductPricingSummary
}

export interface PublicProductDetail {
  id: string
  roomCategoryId: string
  roomCategory: {
    id: string
    name: string
    slug: string
    defaultDimensionUnit: DimensionUnit
  } | null
  name: string
  slug: string
  sku: string | null
  tier: ProductTier | null
  description: string
  pricingMethod: PricingMethod
  defaultMaterialId: string | null
  defaultFinishId: string | null
  dimensionConstraints: DimensionConstraints | null
  isFeatured: boolean
  sortOrder: number
  images: Array<{
    id: string
    storageProvider?: string
    cloudinaryPublicId: string | null
    staticAssetId?: string | null
    secureUrl: string
    altText: string
    materialId: string | null
    finishId: string | null
    isPrimary: boolean
    sortOrder: number
  }>
  allowedMaterials: Array<{
    id: string
    name: string
    slug: string
    category: MaterialCategory
    tier: ProductTier | null
    description: string
    image: ImageMetadata | null
  }>
  allowedFinishes: Array<{
    id: string
    name: string
    slug: string
    description: string
    compatibleMaterialIds: string[]
    colourPalette: ColourSwatch[]
    image: ImageMetadata | null
  }>
  options: Array<{
    id: string
    name: string
    description: string | null
    optionType: OptionType
    isRequired: boolean
    allowedMaterialIds: string[]
    allowedFinishIds: string[]
  }>
  pricing: PublicProductPricingSummary
}

export interface PublicPackageSummary {
  id: string
  name: string
  slug: string
  description: string
  image: ImageMetadata | null
  sortOrder: number
  inclusions: Array<{
    id: string
    productId: string
    productName: string
    productSlug: string
    pricingMethod: PricingMethod
    quantity: number
    notes: string | null
  }>
}

export interface ClientCustomerProject {
  id: string
  projectCode: string
  ownerType: 'GUEST' | 'USER'
  status: ProjectStatus
  propertyDetails: PropertyDetails
  currency: 'INR'
  lastActivityAt: string
  createdAt: string
  updatedAt: string
}

export interface ClientProjectRoom {
  id: string
  projectId: string
  roomCategoryId: string
  customName?: string | null
  dimensions?: RoomDimensions | null
  sortOrder: number
}

export interface ClientProjectSelection {
  id: string
  projectId: string
  projectRoomId: string
  productId: string
  materialId?: string | null
  finishId?: string | null
  selectedColour?: ColourSwatch | null
  selectedOptionIds: string[]
  dimensions?: RoomDimensions | null
  quantity: number
  notes?: string | null
}

export interface ProjectBundleResponse {
  project: ClientCustomerProject
  rooms: ClientProjectRoom[]
  selections: ClientProjectSelection[]
  estimate: ProjectEstimateResult
}

export interface QuotationRecordDto {
  id: string
  projectId: string
  customerName: string
  phone: string
  email?: string | null
  preferredContactMethod: ContactMethod
  notes?: string | null
  status: QuotationStatus
  frozenEstimateSnapshot?: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface QuotationSubmissionResponse {
  quotation: QuotationRecordDto
  quotationReference: string
  projectStatus: ProjectStatus
  idempotent: boolean
}

// Admin DTOs
export interface AdminRoomCategoryDto {
  id: string
  name: string
  slug: string
  description: string
  image?: ImageMetadata | null
  defaultDimensionUnit: DimensionUnit
  sortOrder: number
  isActive: boolean
  updatedAt: string
}

export interface AdminProductDto {
  id: string
  roomCategoryId: string
  name: string
  slug: string
  sku?: string | null
  tier?: ProductTier | null
  description: string
  pricingMethod: PricingMethod
  allowedMaterialIds: string[]
  allowedFinishIds: string[]
  defaultMaterialId?: string | null
  defaultFinishId?: string | null
  dimensionConstraints?: DimensionConstraints | null
  isFeatured: boolean
  isPublished: boolean
  sortOrder: number
  updatedAt: string
}

export interface AdminMaterialDto {
  id: string
  name: string
  slug: string
  category: MaterialCategory
  tier?: ProductTier | null
  description: string
  image?: ImageMetadata | null
  isActive: boolean
  sortOrder: number
  updatedAt: string
}

export interface AdminFinishDto {
  id: string
  name: string
  slug: string
  description: string
  compatibleMaterialIds: string[]
  colourPalette: ColourSwatch[]
  image?: ImageMetadata | null
  isActive: boolean
  sortOrder: number
  updatedAt: string
}

export interface AdminPricingVersionDto {
  id: string
  name: string
  versionNumber: number
  status: PricingVersionStatus
  effectiveFrom: string
  effectiveTo?: string | null
  createdBy: string
  approvedBy?: string | null
  publishedBy?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminPricingRuleDto {
  id: string
  pricingVersionId: string
  productId: string
  pricingMethod: PricingMethod
  ratePaise: number | null
  minChargePaise?: number | null
  currency: 'INR'
  unitLabel?: string | null
  installationAdjustment?: PricingAdjustmentMeta | null
  materialAdjustments?: Record<string, PricingAdjustmentMeta> | null
  finishAdjustments?: Record<string, PricingAdjustmentMeta> | null
  status: PricingRuleStatus
  updatedAt: string
}

export interface AdminPackageDto {
  id: string
  name: string
  slug: string
  description: string
  image?: ImageMetadata | null
  isActive: boolean
  sortOrder: number
  updatedAt: string
}

export interface AdminAuditLogDto {
  id: string
  actorUserId: string
  actorRole: string
  action: string
  entityType: string
  entityId: string
  metadata: Record<string, unknown>
  createdAt: string
}
