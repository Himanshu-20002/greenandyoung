import { ObjectId, type Collection, type Db } from 'mongodb'
import { getDb } from '@/lib/mongodb'
import { normalizeDoc, normalizeDocs } from '@/lib/db-helpers'
import { INTERIOR_COLLECTIONS } from './constants'
import type {
  AuditLogDoc,
  CustomerProjectDoc,
  FinishDoc,
  InteriorPackageDoc,
  MaterialDoc,
  PackageInclusionDoc,
  PricingRuleDoc,
  PricingVersionDoc,
  ProductDoc,
  ProductImageDoc,
  ProductOptionDoc,
  ProjectAttachmentDoc,
  ProjectRoomDoc,
  ProjectSelectionDoc,
  QuotationRequestDoc,
  RoomCategoryDoc,
} from './types'

export type InteriorErrorCode =
  | 'INVALID_ID'
  | 'NOT_FOUND'
  | 'DUPLICATE_KEY'
  | 'VALIDATION_ERROR'

export class InteriorDataError extends Error {
  readonly code: InteriorErrorCode

  constructor(code: InteriorErrorCode, message: string) {
    super(message)
    this.name = 'InteriorDataError'
    this.code = code
  }
}

/**
 * Strictly parses a 24-character hex string into a MongoDB ObjectId.
 * Rejects malformed IDs before any database query is executed.
 */
export function parseObjectId(id: string, fieldName = 'id'): ObjectId {
  if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id.trim())) {
    throw new InteriorDataError('INVALID_ID', `Invalid MongoDB ObjectId for ${fieldName}.`)
  }
  return new ObjectId(id.trim())
}

export function parseOptionalObjectId(
  id: string | null | undefined,
  fieldName = 'id'
): ObjectId | null {
  if (id === undefined || id === null || id === '') return null
  return parseObjectId(id, fieldName)
}

export function parseObjectIdArray(ids: string[] | undefined, fieldName = 'ids'): ObjectId[] {
  if (!ids || ids.length === 0) return []
  return ids.map((id, idx) => parseObjectId(id, `${fieldName}[${idx}]`))
}

/**
 * Translates MongoDB duplicate-key errors (code 11000) into typed InteriorDataError.
 */
export function rethrowMongoError(error: unknown, fallbackMessage: string): never {
  if (error instanceof InteriorDataError) {
    throw error
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  ) {
    throw new InteriorDataError('DUPLICATE_KEY', 'A record with this unique value already exists.')
  }
  throw new Error(fallbackMessage)
}

export interface InteriorCollections {
  roomCategories: Collection<RoomCategoryDoc>
  products: Collection<ProductDoc>
  productImages: Collection<ProductImageDoc>
  materials: Collection<MaterialDoc>
  finishes: Collection<FinishDoc>
  productOptions: Collection<ProductOptionDoc>
  pricingVersions: Collection<PricingVersionDoc>
  pricingRules: Collection<PricingRuleDoc>
  packages: Collection<InteriorPackageDoc>
  packageInclusions: Collection<PackageInclusionDoc>
  customerProjects: Collection<CustomerProjectDoc>
  projectRooms: Collection<ProjectRoomDoc>
  projectSelections: Collection<ProjectSelectionDoc>
  quotationRequests: Collection<QuotationRequestDoc>
  projectAttachments: Collection<ProjectAttachmentDoc>
  auditLogs: Collection<AuditLogDoc>
}

/**
 * Returns typed MongoDB Collection handles for all 16 Smart Interior Studio collections.
 * Reuses the existing `getDb()` singleton from `lib/mongodb.ts`.
 */
export async function getInteriorCollections(dbOverride?: Db): Promise<InteriorCollections> {
  const db = dbOverride ?? (await getDb())
  return {
    roomCategories: db.collection<RoomCategoryDoc>(INTERIOR_COLLECTIONS.ROOM_CATEGORIES),
    products: db.collection<ProductDoc>(INTERIOR_COLLECTIONS.PRODUCTS),
    productImages: db.collection<ProductImageDoc>(INTERIOR_COLLECTIONS.PRODUCT_IMAGES),
    materials: db.collection<MaterialDoc>(INTERIOR_COLLECTIONS.MATERIALS),
    finishes: db.collection<FinishDoc>(INTERIOR_COLLECTIONS.FINISHES),
    productOptions: db.collection<ProductOptionDoc>(INTERIOR_COLLECTIONS.PRODUCT_OPTIONS),
    pricingVersions: db.collection<PricingVersionDoc>(INTERIOR_COLLECTIONS.PRICING_VERSIONS),
    pricingRules: db.collection<PricingRuleDoc>(INTERIOR_COLLECTIONS.PRICING_RULES),
    packages: db.collection<InteriorPackageDoc>(INTERIOR_COLLECTIONS.PACKAGES),
    packageInclusions: db.collection<PackageInclusionDoc>(INTERIOR_COLLECTIONS.PACKAGE_INCLUSIONS),
    customerProjects: db.collection<CustomerProjectDoc>(INTERIOR_COLLECTIONS.CUSTOMER_PROJECTS),
    projectRooms: db.collection<ProjectRoomDoc>(INTERIOR_COLLECTIONS.PROJECT_ROOMS),
    projectSelections: db.collection<ProjectSelectionDoc>(INTERIOR_COLLECTIONS.PROJECT_SELECTIONS),
    quotationRequests: db.collection<QuotationRequestDoc>(INTERIOR_COLLECTIONS.QUOTATION_REQUESTS),
    projectAttachments: db.collection<ProjectAttachmentDoc>(INTERIOR_COLLECTIONS.PROJECT_ATTACHMENTS),
    auditLogs: db.collection<AuditLogDoc>(INTERIOR_COLLECTIONS.AUDIT_LOGS),
  }
}

export { normalizeDoc, normalizeDocs }
