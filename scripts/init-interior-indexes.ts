/**
 * Idempotent MongoDB index initialisation for Smart Interior Studio (`interior_*` collections only).
 *
 * Safety guards:
 * - Refuses to run when NODE_ENV === 'production'.
 * - Requires explicit non-production opt-in: ALLOW_INTERIOR_INDEX_INIT=true.
 * - Never drops or rebuilds existing indexes.
 * - Never prints connection URIs or credentials.
 * - No TTL deletion indexes on projects, quotations, or audit logs.
 */

import { pathToFileURL } from 'node:url'
import type { Db, IndexSpecification, CreateIndexesOptions } from 'mongodb'
import { client, getDb } from '../lib/mongodb'
import { INTERIOR_COLLECTIONS } from '../lib/interior/constants'

interface IndexDefinition {
  collection: string
  keys: IndexSpecification
  options: CreateIndexesOptions
  rationale: string
}

export const INTERIOR_INDEX_DEFINITIONS: readonly IndexDefinition[] = [
  // 1. RoomCategory
  {
    collection: INTERIOR_COLLECTIONS.ROOM_CATEGORIES,
    keys: { slug: 1 },
    options: {
      name: 'ux_room_categories_slug_active',
      unique: true,
      partialFilterExpression: { deletedAt: null },
    },
    rationale: 'Unique room slug among non-deleted records while allowing soft-deleted archive reuse.',
  },
  {
    collection: INTERIOR_COLLECTIONS.ROOM_CATEGORIES,
    keys: { isActive: 1, sortOrder: 1 },
    options: { name: 'ix_room_categories_active_sort' },
    rationale: 'Fast ordered lookup of active room categories for storefront navigation.',
  },

  // 2. Product
  {
    collection: INTERIOR_COLLECTIONS.PRODUCTS,
    keys: { slug: 1 },
    options: {
      name: 'ux_products_slug_active',
      unique: true,
      partialFilterExpression: { deletedAt: null },
    },
    rationale: 'Unique product URL slug among non-deleted products.',
  },
  {
    collection: INTERIOR_COLLECTIONS.PRODUCTS,
    keys: { sku: 1 },
    options: {
      name: 'ux_products_sku_present',
      unique: true,
      partialFilterExpression: { sku: { $type: 'string' }, deletedAt: null },
    },
    rationale: 'Unique SKU only when a non-null string SKU is provided (prevents null collisions).',
  },
  {
    collection: INTERIOR_COLLECTIONS.PRODUCTS,
    keys: { roomCategoryId: 1, isPublished: 1, sortOrder: 1 },
    options: { name: 'ix_products_room_published_sort' },
    rationale: 'Primary storefront catalogue listing by room category.',
  },

  // 3. ProductImage
  {
    collection: INTERIOR_COLLECTIONS.PRODUCT_IMAGES,
    keys: { productId: 1, isPrimary: -1, sortOrder: 1 },
    options: { name: 'ix_product_images_product_sort' },
    rationale: 'Ordered gallery & primary image lookup per product.',
  },

  // 4. Material
  {
    collection: INTERIOR_COLLECTIONS.MATERIALS,
    keys: { slug: 1 },
    options: {
      name: 'ux_materials_slug_active',
      unique: true,
      partialFilterExpression: { deletedAt: null },
    },
    rationale: 'Unique material slug among active/non-deleted records.',
  },
  {
    collection: INTERIOR_COLLECTIONS.MATERIALS,
    keys: { isActive: 1, sortOrder: 1 },
    options: { name: 'ix_materials_active_sort' },
    rationale: 'Fast active material swatch queries.',
  },

  // 5. Finish
  {
    collection: INTERIOR_COLLECTIONS.FINISHES,
    keys: { slug: 1 },
    options: {
      name: 'ux_finishes_slug_active',
      unique: true,
      partialFilterExpression: { deletedAt: null },
    },
    rationale: 'Unique finish slug among active/non-deleted records.',
  },
  {
    collection: INTERIOR_COLLECTIONS.FINISHES,
    keys: { isActive: 1, sortOrder: 1 },
    options: { name: 'ix_finishes_active_sort' },
    rationale: 'Fast active finish lookup.',
  },
  {
    collection: INTERIOR_COLLECTIONS.FINISHES,
    keys: { compatibleMaterialIds: 1, isActive: 1 },
    options: { name: 'ix_finishes_compatible_materials' },
    rationale: 'Multikey index for filtering finishes compatible with a selected material.',
  },

  // 6. ProductOption
  {
    collection: INTERIOR_COLLECTIONS.PRODUCT_OPTIONS,
    keys: { productId: 1, isActive: 1, sortOrder: 1 },
    options: { name: 'ix_product_options_product_active_sort' },
    rationale: 'Ordered active configurator options per product.',
  },

  // 7. PricingVersion
  {
    collection: INTERIOR_COLLECTIONS.PRICING_VERSIONS,
    keys: { versionNumber: 1 },
    options: { name: 'ux_pricing_versions_number', unique: true },
    rationale: 'Globally unique monotonic pricing version number.',
  },
  {
    collection: INTERIOR_COLLECTIONS.PRICING_VERSIONS,
    keys: { status: 1, effectiveFrom: -1 },
    options: { name: 'ix_pricing_versions_status_effective' },
    rationale: 'Fast resolution of the currently active PUBLISHED pricing version.',
  },

  // 8. PricingRule
  {
    collection: INTERIOR_COLLECTIONS.PRICING_RULES,
    keys: { pricingVersionId: 1, productId: 1 },
    options: {
      name: 'ux_pricing_rules_version_product_active',
      unique: true,
      partialFilterExpression: { deletedAt: null },
    },
    rationale: 'At most one active pricing rule per (pricingVersionId, productId) pair.',
  },

  // 9. InteriorPackage
  {
    collection: INTERIOR_COLLECTIONS.PACKAGES,
    keys: { slug: 1 },
    options: {
      name: 'ux_packages_slug_active',
      unique: true,
      partialFilterExpression: { deletedAt: null },
    },
    rationale: 'Unique interior package slug among non-deleted packages.',
  },
  {
    collection: INTERIOR_COLLECTIONS.PACKAGES,
    keys: { isActive: 1, sortOrder: 1 },
    options: { name: 'ix_packages_active_sort' },
    rationale: 'Fast ordered listing of active interior packages.',
  },

  // 10. PackageInclusion
  {
    collection: INTERIOR_COLLECTIONS.PACKAGE_INCLUSIONS,
    keys: { packageId: 1, sortOrder: 1 },
    options: { name: 'ix_package_inclusions_package_sort' },
    rationale: 'Ordered inclusion items per interior package.',
  },

  // 11. CustomerProject
  {
    collection: INTERIOR_COLLECTIONS.CUSTOMER_PROJECTS,
    keys: { projectCode: 1 },
    options: { name: 'ux_customer_projects_code', unique: true },
    rationale: 'Unique non-sequential project reference code.',
  },
  {
    collection: INTERIOR_COLLECTIONS.CUSTOMER_PROJECTS,
    keys: { guestTokenHash: 1 },
    options: {
      name: 'ux_customer_projects_guest_token_hash',
      unique: true,
      partialFilterExpression: { guestTokenHash: { $type: 'string' }, deletedAt: null },
    },
    rationale: 'Unique lookup by guestTokenHash only when present (allows USER-owned projects with null hash).',
  },
  {
    collection: INTERIOR_COLLECTIONS.CUSTOMER_PROJECTS,
    keys: { userId: 1, updatedAt: -1 },
    options: { name: 'ix_customer_projects_user_updated' },
    rationale: 'Fast listing of projects for authenticated users sorted by recent activity.',
  },

  // 12. ProjectRoom
  {
    collection: INTERIOR_COLLECTIONS.PROJECT_ROOMS,
    keys: { projectId: 1, sortOrder: 1 },
    options: { name: 'ix_project_rooms_project_sort' },
    rationale: 'Ordered rooms within a customer project.',
  },

  // 13. ProjectSelection
  {
    collection: INTERIOR_COLLECTIONS.PROJECT_SELECTIONS,
    keys: { projectId: 1, projectRoomId: 1 },
    options: { name: 'ix_project_selections_project_room' },
    rationale: 'Fast lookup of configured selections by project and room.',
  },

  // 14. QuotationRequest
  {
    collection: INTERIOR_COLLECTIONS.QUOTATION_REQUESTS,
    keys: { projectId: 1, createdAt: -1 },
    options: { name: 'ix_quotation_requests_project_created' },
    rationale: 'Quotation history lookup for a given customer project.',
  },
  {
    collection: INTERIOR_COLLECTIONS.QUOTATION_REQUESTS,
    keys: { status: 1, createdAt: -1 },
    options: { name: 'ix_quotation_requests_status_created' },
    rationale: 'Admin CRM pipeline filtering by quotation status and newest first.',
  },

  // 15. ProjectAttachment
  {
    collection: INTERIOR_COLLECTIONS.PROJECT_ATTACHMENTS,
    keys: { projectId: 1, createdAt: -1 },
    options: { name: 'ix_project_attachments_project_created' },
    rationale: 'Ordered attachment listing per customer project.',
  },

  // 16. AuditLog (Append-only, no TTL)
  {
    collection: INTERIOR_COLLECTIONS.AUDIT_LOGS,
    keys: { entityId: 1, createdAt: -1 },
    options: { name: 'ix_audit_logs_entity_created' },
    rationale: 'Audit trail timeline lookup by entity.',
  },
  {
    collection: INTERIOR_COLLECTIONS.AUDIT_LOGS,
    keys: { actorUserId: 1, createdAt: -1 },
    options: { name: 'ix_audit_logs_actor_created' },
    rationale: 'Audit trail lookup by staff actor.',
  },
] as const

export async function ensureInteriorIndexes(db: Db): Promise<string[]> {
  const created: string[] = []
  for (const def of INTERIOR_INDEX_DEFINITIONS) {
    const name = await db.collection(def.collection).createIndex(def.keys, def.options)
    created.push(`${def.collection}.${name}`)
  }
  return created
}

function assertNonProductionEnvironment(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('REFUSED: init-interior-indexes.ts cannot run when NODE_ENV=production.')
  }
  if (process.env.ALLOW_INTERIOR_INDEX_INIT !== 'true') {
    throw new Error(
      'REFUSED: Set ALLOW_INTERIOR_INDEX_INIT=true explicitly in a non-production environment to run index initialisation.'
    )
  }
  const dbName = (process.env.MONGODB_DB || 'greenandyoung').toLowerCase()
  if (dbName.includes('prod')) {
    throw new Error('REFUSED: Target database name indicates a production database.')
  }
}

async function main() {
  assertNonProductionEnvironment()
  const db = await getDb()
  const results = await ensureInteriorIndexes(db)
  console.log(`[Interior Indexes] Verified/created ${results.length} indexes:`)
  for (const entry of results) {
    console.log(`  - ${entry}`)
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  typeof process.argv[1] === 'string' &&
  pathToFileURL(process.argv[1]).href === import.meta.url

if (isDirectExecution) {
  main()
    .catch((err) => {
      console.error('[Interior Indexes] Aborted:', err instanceof Error ? err.message : String(err))
      process.exitCode = 1
    })
    .finally(async () => {
      try {
        await client.close()
      } catch {
        // Ignore if client was never connected
      }
    })
}
