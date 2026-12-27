import type { ObjectId } from 'mongodb'
import type { Role } from '../db-types'
import type {
  AdjustmentType,
  AttachmentResourceType,
  AuditEntityType,
  BhkConfig,
  ContactMethod,
  DimensionUnit,
  ImageStorageProvider,
  MaterialCategory,
  MONEY_CURRENCY,
  OptionType,
  PricingMethod,
  PricingRuleStatus,
  PricingVersionStatus,
  ProductTier,
  ProjectOwnerType,
  ProjectStatus,
  PropertyType,
  QuotationStatus,
} from './constants'

export interface ImageMetadata {
  storageProvider?: ImageStorageProvider
  cloudinaryPublicId?: string | null
  staticAssetId?: string | null
  secureUrl: string
  altText?: string | null
}

export interface ColourSwatch {
  name: string
  hex: string
  swatchUrl?: string | null
}

export interface DimensionConstraints {
  minLengthFt?: number | null
  maxLengthFt?: number | null
  minWidthFt?: number | null
  maxWidthFt?: number | null
  minHeightFt?: number | null
  maxHeightFt?: number | null
  minAreaSqft?: number | null
  maxAreaSqft?: number | null
}

export interface RoomDimensions {
  lengthFt?: number | null
  widthFt?: number | null
  heightFt?: number | null
  runningFt?: number | null
  areaSqft?: number | null
}

export interface PropertyDetails {
  propertyType: PropertyType
  bhkConfig: BhkConfig
  carpetAreaSqft: number
  city: string
  societyName?: string | null
}

export interface BaseTimestamps {
  createdAt: Date
  updatedAt: Date
}

export interface SoftDeletable {
  deletedAt?: Date | null
}

// 1. RoomCategory
export interface RoomCategoryDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  name: string
  slug: string
  description: string
  image?: ImageMetadata | null
  defaultDimensionUnit: DimensionUnit
  sortOrder: number
  isActive: boolean
}

// 2. Product
export interface ProductDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  roomCategoryId: ObjectId
  name: string
  slug: string
  sku?: string | null
  tier?: ProductTier | null
  description: string
  pricingMethod: PricingMethod
  allowedMaterialIds: ObjectId[]
  allowedFinishIds: ObjectId[]
  defaultMaterialId?: ObjectId | null
  defaultFinishId?: ObjectId | null
  dimensionConstraints?: DimensionConstraints | null
  isFeatured: boolean
  isPublished: boolean
  sortOrder: number
}

// 3. ProductImage
export interface ProductImageDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  productId: ObjectId
  storageProvider?: ImageStorageProvider
  cloudinaryPublicId?: string | null
  staticAssetId?: string | null
  secureUrl: string
  altText: string
  materialId?: ObjectId | null
  finishId?: ObjectId | null
  isPrimary: boolean
  sortOrder: number
}

// 4. Material (Single source of compatibility truth lives on Finish.compatibleMaterialIds)
export interface MaterialDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  name: string
  slug: string
  category: MaterialCategory
  tier?: ProductTier | null
  description: string
  image?: ImageMetadata | null
  isActive: boolean
  sortOrder: number
}

// 5. Finish
export interface FinishDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  name: string
  slug: string
  description: string
  compatibleMaterialIds: ObjectId[]
  colourPalette: ColourSwatch[]
  image?: ImageMetadata | null
  isActive: boolean
  sortOrder: number
}

// 6. ProductOption
export interface ProductOptionDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  productId: ObjectId
  name: string
  description?: string | null
  optionType: OptionType
  isRequired: boolean
  isActive: boolean
  sortOrder: number
  allowedMaterialIds: ObjectId[]
  allowedFinishIds: ObjectId[]
}

// 7. PricingVersion
export interface PricingVersionDoc extends BaseTimestamps {
  _id: ObjectId
  name: string
  versionNumber: number
  status: PricingVersionStatus
  effectiveFrom: Date
  effectiveTo?: Date | null
  createdBy: ObjectId
  approvedBy?: ObjectId | null
  publishedBy?: ObjectId | null
  notes?: string | null
}

// 8. PricingRule (Money represented strictly as integer paise: 1 INR = 100 paise)
export interface PricingAdjustmentMeta {
  type: AdjustmentType
  /** Integer paise for FLAT / PER_UNIT; bounded percentage (0..500) for PERCENTAGE */
  value: number
}

export interface PricingRuleDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  pricingVersionId: ObjectId
  productId: ObjectId
  pricingMethod: PricingMethod
  /** Integer paise (e.g. Rs 2,500.00 = 250000 paise). Null only for CUSTOM_QUOTE */
  ratePaise: number | null
  minChargePaise?: number | null
  currency: typeof MONEY_CURRENCY
  unitLabel?: string | null
  installationAdjustment?: PricingAdjustmentMeta | null
  materialAdjustments?: Record<string, PricingAdjustmentMeta> | null
  finishAdjustments?: Record<string, PricingAdjustmentMeta> | null
  status: PricingRuleStatus
}

// 9. InteriorPackage
export interface InteriorPackageDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  name: string
  slug: string
  description: string
  image?: ImageMetadata | null
  isActive: boolean
  sortOrder: number
}

// 10. PackageInclusion
export interface PackageInclusionDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  packageId: ObjectId
  productId: ObjectId
  quantity: number
  notes?: string | null
  sortOrder: number
}

// 11. CustomerProject (Never stores raw guest token — only SHA-256 guestTokenHash)
export interface CustomerProjectDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  projectCode: string
  ownerType: ProjectOwnerType
  userId?: ObjectId | null
  guestTokenHash?: string | null
  status: ProjectStatus
  propertyDetails: PropertyDetails
  currency: typeof MONEY_CURRENCY
  lastActivityAt: Date
}

/** Public-safe CustomerProject view explicitly omitting guestTokenHash */
export type PublicCustomerProjectRecord = Omit<CustomerProjectDoc, '_id' | 'guestTokenHash'> & {
  id: string
}

// 12. ProjectRoom
export interface ProjectRoomDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  projectId: ObjectId
  roomCategoryId: ObjectId
  customName?: string | null
  dimensions?: RoomDimensions | null
  sortOrder: number
}

// 13. ProjectSelection
export interface ProjectSelectionDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  projectId: ObjectId
  projectRoomId: ObjectId
  productId: ObjectId
  materialId?: ObjectId | null
  finishId?: ObjectId | null
  selectedColour?: ColourSwatch | null
  selectedOptionIds: ObjectId[]
  dimensions?: RoomDimensions | null
  quantity: number
  notes?: string | null
}

// 14. QuotationRequest
export interface QuotationRequestDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  projectId: ObjectId
  customerName: string
  phone: string
  email?: string | null
  preferredContactMethod: ContactMethod
  notes?: string | null
  status: QuotationStatus
  /** Populated in Milestone 3/4 when pricing engine freezes an immutable estimate snapshot */
  frozenEstimateSnapshot?: Record<string, unknown> | null
}

// 15. ProjectAttachment
export interface ProjectAttachmentDoc extends BaseTimestamps, SoftDeletable {
  _id: ObjectId
  projectId: ObjectId
  cloudinaryPublicId: string
  secureUrl: string
  resourceType: AttachmentResourceType
  mimeType: string
  sizeBytes: number
  originalFilename: string
}

// 16. AuditLog (Append-only — never soft-deleted)
export interface AuditLogDoc {
  _id: ObjectId
  actorUserId: ObjectId
  actorRole: Role
  action: string
  entityType: AuditEntityType
  entityId: string
  metadata: Record<string, unknown>
  createdAt: Date
}
