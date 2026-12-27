/**
 * Migrates local `/images/interior-studio/...` image references in MongoDB
 * to their uploaded Cloudinary `secureUrl` and `cloudinaryPublicId` from
 * `docs/interior-studio/cloudinary-media-manifest.json`.
 *
 * Usage:
 *   npx tsx scripts/migrate-interior-db-to-cloudinary.ts --dry-run
 *   npx tsx scripts/migrate-interior-db-to-cloudinary.ts
 */

import fs from 'node:fs'
import path from 'node:path'
import { MongoClient } from 'mongodb'

function loadEnvFile(envPath: string) {
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIdx = line.indexOf('=')
    if (eqIdx <= 0) continue
    const key = line.slice(0, eqIdx).trim()
    let val = line.slice(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

interface ManifestAsset {
  localPath: string
  publicId: string
  resourceType: 'image' | 'video'
  secureUrl: string
  width: number
  height: number
  format: string
  bytes: number
}

interface ManifestFile {
  cloudName: string
  assets: ManifestAsset[]
}

function toOptimizedUrl(asset: ManifestAsset): string {
  const marker = '/upload/'
  const idx = asset.secureUrl.indexOf(marker)
  if (idx < 0) return asset.secureUrl
  const prefix = asset.secureUrl.slice(0, idx + marker.length)
  const suffix = asset.secureUrl.slice(idx + marker.length)
  if (suffix.startsWith('f_auto')) return asset.secureUrl
  return `${prefix}f_auto,q_auto/${suffix}`
}

async function main() {
  const rootDir = process.cwd()
  loadEnvFile(path.join(rootDir, '.env'))

  const dryRun = process.argv.includes('--dry-run')
  const mongoUri = process.env.MONGODB_URI
  const dbName = process.env.MONGODB_DB || 'greenandyoung'
  if (!mongoUri) throw new Error('MONGODB_URI is not set in .env')

  const manifestPath = path.join(rootDir, 'docs', 'interior-studio', 'cloudinary-media-manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ManifestFile
  const byLocalPath = new Map<string, ManifestAsset>(
    manifest.assets.map((a) => [a.localPath, a])
  )

  const client = new MongoClient(mongoUri)
  await client.connect()
  const db = client.db(dbName)

  const summary = {
    roomsUpdated: 0,
    productImagesUpdated: 0,
    materialsUpdated: 0,
    finishesUpdated: 0,
  }

  try {
    // 1. interior_room_categories
    const roomsCol = db.collection('interior_room_categories')
    const rooms = await roomsCol.find({ deletedAt: null }).toArray()
    for (const doc of rooms) {
      const currentUrl = doc.image?.secureUrl as string | undefined
      if (!currentUrl || !currentUrl.startsWith('/images/')) continue
      const asset = byLocalPath.get(currentUrl)
      if (!asset) continue
      summary.roomsUpdated += 1
      if (!dryRun) {
        await roomsCol.updateOne(
          { _id: doc._id },
          {
            $set: {
              'image.storageProvider': 'CLOUDINARY',
              'image.secureUrl': toOptimizedUrl(asset),
              'image.cloudinaryPublicId': asset.publicId,
              updatedAt: new Date(),
            },
          }
        )
      }
    }

    // 2. interior_product_images
    const prodImgCol = db.collection('interior_product_images')
    const prodImgs = await prodImgCol.find({ deletedAt: null }).toArray()
    for (const doc of prodImgs) {
      const currentUrl = doc.secureUrl as string | undefined
      if (!currentUrl || !currentUrl.startsWith('/images/')) continue
      const asset = byLocalPath.get(currentUrl)
      if (!asset) continue
      summary.productImagesUpdated += 1
      if (!dryRun) {
        await prodImgCol.updateOne(
          { _id: doc._id },
          {
            $set: {
              storageProvider: 'CLOUDINARY',
              secureUrl: toOptimizedUrl(asset),
              cloudinaryPublicId: asset.publicId,
              updatedAt: new Date(),
            },
          }
        )
      }
    }

    // 3. interior_materials
    const matCol = db.collection('interior_materials')
    const mats = await matCol.find({ deletedAt: null }).toArray()
    for (const doc of mats) {
      const currentUrl = doc.image?.secureUrl as string | undefined
      if (!currentUrl || !currentUrl.startsWith('/images/')) continue
      const asset = byLocalPath.get(currentUrl)
      if (!asset) continue
      summary.materialsUpdated += 1
      if (!dryRun) {
        await matCol.updateOne(
          { _id: doc._id },
          {
            $set: {
              'image.storageProvider': 'CLOUDINARY',
              'image.secureUrl': toOptimizedUrl(asset),
              'image.cloudinaryPublicId': asset.publicId,
              updatedAt: new Date(),
            },
          }
        )
      }
    }

    // 4. interior_finishes
    const finCol = db.collection('interior_finishes')
    const fins = await finCol.find({ deletedAt: null }).toArray()
    for (const doc of fins) {
      const currentUrl = doc.image?.secureUrl as string | undefined
      if (!currentUrl || !currentUrl.startsWith('/images/')) continue
      const asset = byLocalPath.get(currentUrl)
      if (!asset) continue
      summary.finishesUpdated += 1
      if (!dryRun) {
        await finCol.updateOne(
          { _id: doc._id },
          {
            $set: {
              'image.storageProvider': 'CLOUDINARY',
              'image.secureUrl': toOptimizedUrl(asset),
              'image.cloudinaryPublicId': asset.publicId,
              updatedAt: new Date(),
            },
          }
        )
      }
    }

    console.log(
      `MongoDB Cloudinary migration (${dryRun ? 'DRY RUN' : 'APPLIED'}):`,
      JSON.stringify(summary)
    )
  } finally {
    await client.close()
  }
}

main().catch((err) => {
  console.error('MongoDB Cloudinary migration failed:', err)
  process.exit(1)
})
