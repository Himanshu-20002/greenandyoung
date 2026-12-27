/**
 * Staging-only idempotent starter catalogue bootstrapper for Smart Interior Studio.
 *
 * Usage:
 *   Dry-run (default, zero DB connections):
 *     node <compiled-path> --dry-run
 *
 *   Staging apply (requires explicit staging env + guard):
 *     INTERIOR_ALLOW_BOOTSTRAP=true MONGODB_STAGING_URI="mongodb://127.0.0.1:27017/greenandyoung_staging" node <compiled-path> --apply
 *
 * Safety invariants:
 * - Hard-aborts if NODE_ENV === 'production'.
 * - Hard-aborts if MONGODB_STAGING_URI is missing, equals MONGODB_URI, or targets production Atlas.
 * - Zero destructive deletes; strictly idempotent upserts keyed by stable slug.
 * - Creates 0 prices, 0 pricing rules, 0 pricing versions, 0 inferred finish HEX values.
 */
import fs from 'node:fs'
import path from 'node:path'
import { MongoClient, ObjectId } from 'mongodb'
import {
  BOOTSTRAP_FINISHES,
  BOOTSTRAP_MATERIALS,
  BOOTSTRAP_PRODUCTS,
  BOOTSTRAP_ROOMS,
} from '../lib/interior/bootstrap-catalogue-data'
import { INTERIOR_COLLECTIONS } from '../lib/interior/constants'
import {
  createFinishSchema,
  createMaterialSchema,
  createProductImageSchema,
  createProductSchema,
  createRoomCategorySchema,
} from '../lib/interior/schemas'

const REPO_ROOT = process.cwd()

function assertLocalAssetExists(publicUrl: string) {
  const fullPath = path.join(REPO_ROOT, 'public', publicUrl)
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Referenced static asset not found on disk: ${fullPath}`)
  }
}

function validateAllSeedRecords() {
  const placeholderId = new ObjectId().toHexString()

  for (const r of BOOTSTRAP_ROOMS) {
    assertLocalAssetExists(r.secureUrl)
    createRoomCategorySchema.parse({
      name: r.name,
      slug: r.slug,
      description: r.description,
      defaultDimensionUnit: r.defaultDimensionUnit,
      sortOrder: r.sortOrder,
      isActive: r.isActive,
      image: {
        storageProvider: 'LOCAL_STATIC',
        cloudinaryPublicId: null,
        staticAssetId: r.staticAssetId,
        secureUrl: r.secureUrl,
        altText: r.name,
      },
    })
  }

  const roomSlugs = new Set(BOOTSTRAP_ROOMS.map((r) => r.slug))
  for (const p of BOOTSTRAP_PRODUCTS) {
    if (!roomSlugs.has(p.roomSlug)) {
      throw new Error(`Product ${p.slug} references unknown roomSlug ${p.roomSlug}`)
    }
    assertLocalAssetExists(p.secureUrl)
    createProductSchema.parse({
      roomCategoryId: placeholderId,
      name: p.name,
      slug: p.slug,
      description: p.description,
      pricingMethod: p.pricingMethod,
      isFeatured: p.isFeatured,
      isPublished: p.isPublished,
      sortOrder: p.sortOrder,
    })
    createProductImageSchema.parse({
      productId: placeholderId,
      storageProvider: 'LOCAL_STATIC',
      cloudinaryPublicId: null,
      staticAssetId: p.staticAssetId,
      secureUrl: p.secureUrl,
      altText: p.altText,
      isPrimary: true,
      sortOrder: 0,
    })
  }

  for (const m of BOOTSTRAP_MATERIALS) {
    assertLocalAssetExists(m.secureUrl)
    createMaterialSchema.parse({
      name: m.name,
      slug: m.slug,
      category: m.category,
      description: m.description,
      sortOrder: m.sortOrder,
      isActive: m.isActive,
      image: {
        storageProvider: 'LOCAL_STATIC',
        cloudinaryPublicId: null,
        staticAssetId: m.staticAssetId,
        secureUrl: m.secureUrl,
        altText: m.name,
      },
    })
  }

  for (const f of BOOTSTRAP_FINISHES) {
    assertLocalAssetExists(f.secureUrl)
    createFinishSchema.parse({
      name: f.name,
      slug: f.slug,
      description: f.description,
      compatibleMaterialIds: [],
      colourPalette: [],
      sortOrder: f.sortOrder,
      isActive: f.isActive,
      image: {
        storageProvider: 'LOCAL_STATIC',
        cloudinaryPublicId: null,
        staticAssetId: f.staticAssetId,
        secureUrl: f.secureUrl,
        altText: f.name,
      },
    })
  }
}

function assertStagingGuard(): string {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ABORT: Refusing to run catalogue bootstrapper when NODE_ENV=production.')
  }
  if (process.env.INTERIOR_ALLOW_BOOTSTRAP !== 'true') {
    throw new Error('ABORT: Set INTERIOR_ALLOW_BOOTSTRAP=true to permit staging --apply.')
  }
  const stagingUri = process.env.MONGODB_STAGING_URI?.trim()
  if (!stagingUri) {
    throw new Error('ABORT: MONGODB_STAGING_URI must be explicitly provided for --apply.')
  }
  if (process.env.MONGODB_URI && stagingUri === process.env.MONGODB_URI.trim()) {
    throw new Error('ABORT: MONGODB_STAGING_URI matches MONGODB_URI (production guard triggered).')
  }
  if (/mbdm1rj\.mongodb\.net/i.test(stagingUri)) {
    throw new Error('ABORT: Refusing to write to production Atlas cluster host.')
  }
  return stagingUri
}

async function main() {
  const isApply = process.argv.includes('--apply')
  validateAllSeedRecords()

  console.log('=== Smart Interior Studio Catalogue Bootstrap ===')
  console.log(`Mode: ${isApply ? 'APPLY (STAGING)' : 'DRY-RUN (ZERO DB CONNECTIONS)'}`)
  console.log(`Validated Rooms:           ${BOOTSTRAP_ROOMS.length} (active: ${BOOTSTRAP_ROOMS.filter((r) => r.isActive).length})`)
  console.log(`Validated Products:        ${BOOTSTRAP_PRODUCTS.length} (published: 0, draft: ${BOOTSTRAP_PRODUCTS.length})`)
  console.log(`Validated Product Images:  ${BOOTSTRAP_PRODUCTS.length} (LOCAL_STATIC WebP)`)
  console.log(`Validated Materials:       ${BOOTSTRAP_MATERIALS.length} (active: 0, inactive: ${BOOTSTRAP_MATERIALS.length})`)
  console.log(`Validated Finishes:        ${BOOTSTRAP_FINISHES.length} (active: 0, inactive: ${BOOTSTRAP_FINISHES.length}, inferred HEX: 0)`)
  console.log('Pricing Versions/Rules:    0 (strictly excluded)')

  if (!isApply) {
    console.log('DRY_RUN_PASSED: All 80 catalogue/image records validated against Zod schemas and verified on disk.')
    return
  }

  const stagingUri = assertStagingGuard()
  const client = new MongoClient(stagingUri)
  await client.connect()

  try {
    const db = client.db()
    const now = new Date()

    const roomsCol = db.collection(INTERIOR_COLLECTIONS.ROOM_CATEGORIES)
    const productsCol = db.collection(INTERIOR_COLLECTIONS.PRODUCTS)
    const imagesCol = db.collection(INTERIOR_COLLECTIONS.PRODUCT_IMAGES)
    const materialsCol = db.collection(INTERIOR_COLLECTIONS.MATERIALS)
    const finishesCol = db.collection(INTERIOR_COLLECTIONS.FINISHES)

    const roomIdBySlug = new Map<string, ObjectId>()

    for (const r of BOOTSTRAP_ROOMS) {
      const res = await roomsCol.findOneAndUpdate(
        { slug: r.slug, deletedAt: null },
        {
          $setOnInsert: {
            _id: new ObjectId(),
            slug: r.slug,
            createdAt: now,
            deletedAt: null,
          },
          $set: {
            name: r.name,
            description: r.description,
            defaultDimensionUnit: r.defaultDimensionUnit,
            sortOrder: r.sortOrder,
            isActive: r.isActive,
            image: {
              storageProvider: 'LOCAL_STATIC',
              cloudinaryPublicId: null,
              staticAssetId: r.staticAssetId,
              secureUrl: r.secureUrl,
              altText: r.name,
            },
            updatedAt: now,
          },
        },
        { upsert: true, returnDocument: 'after' }
      )
      if (res?._id) roomIdBySlug.set(r.slug, res._id as ObjectId)
    }

    for (const p of BOOTSTRAP_PRODUCTS) {
      const roomId = roomIdBySlug.get(p.roomSlug)
      if (!roomId) throw new Error(`Missing upserted room for slug: ${p.roomSlug}`)

      const prodRes = await productsCol.findOneAndUpdate(
        { slug: p.slug, deletedAt: null },
        {
          $setOnInsert: {
            _id: new ObjectId(),
            slug: p.slug,
            sku: null,
            tier: null,
            allowedMaterialIds: [],
            allowedFinishIds: [],
            defaultMaterialId: null,
            defaultFinishId: null,
            dimensionConstraints: null,
            isFeatured: false,
            isPublished: false,
            createdAt: now,
            deletedAt: null,
          },
          $set: {
            roomCategoryId: roomId,
            name: p.name,
            description: p.description,
            pricingMethod: p.pricingMethod,
            sortOrder: p.sortOrder,
            updatedAt: now,
          },
        },
        { upsert: true, returnDocument: 'after' }
      )

      const productId = prodRes?._id as ObjectId
      await imagesCol.updateOne(
        { productId, staticAssetId: p.staticAssetId, deletedAt: null },
        {
          $setOnInsert: {
            _id: new ObjectId(),
            productId,
            createdAt: now,
            deletedAt: null,
          },
          $set: {
            storageProvider: 'LOCAL_STATIC',
            cloudinaryPublicId: null,
            staticAssetId: p.staticAssetId,
            secureUrl: p.secureUrl,
            altText: p.altText,
            materialId: null,
            finishId: null,
            isPrimary: true,
            sortOrder: 0,
            updatedAt: now,
          },
        },
        { upsert: true }
      )
    }

    for (const m of BOOTSTRAP_MATERIALS) {
      await materialsCol.updateOne(
        { slug: m.slug, deletedAt: null },
        {
          $setOnInsert: {
            _id: new ObjectId(),
            slug: m.slug,
            tier: null,
            isActive: false,
            createdAt: now,
            deletedAt: null,
          },
          $set: {
            name: m.name,
            category: m.category,
            description: m.description,
            sortOrder: m.sortOrder,
            image: {
              storageProvider: 'LOCAL_STATIC',
              cloudinaryPublicId: null,
              staticAssetId: m.staticAssetId,
              secureUrl: m.secureUrl,
              altText: m.name,
            },
            updatedAt: now,
          },
        },
        { upsert: true }
      )
    }

    for (const f of BOOTSTRAP_FINISHES) {
      await finishesCol.updateOne(
        { slug: f.slug, deletedAt: null },
        {
          $setOnInsert: {
            _id: new ObjectId(),
            slug: f.slug,
            compatibleMaterialIds: [],
            colourPalette: [],
            isActive: false,
            createdAt: now,
            deletedAt: null,
          },
          $set: {
            name: f.name,
            description: f.description,
            sortOrder: f.sortOrder,
            image: {
              storageProvider: 'LOCAL_STATIC',
              cloudinaryPublicId: null,
              staticAssetId: f.staticAssetId,
              secureUrl: f.secureUrl,
              altText: f.name,
            },
            updatedAt: now,
          },
        },
        { upsert: true }
      )
    }

    console.log('STAGING_BOOTSTRAP_COMPLETE: Idempotent upserts applied safely.')
  } finally {
    await client.close()
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
