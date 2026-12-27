/**
 * Deterministic, idempotent bulk uploader for all Green & Young site & Studio media.
 *
 * Usage:
 *   npx tsx scripts/upload-media-to-cloudinary.ts --dry-run
 *   npx tsx scripts/upload-media-to-cloudinary.ts
 *   npx tsx scripts/upload-media-to-cloudinary.ts --overwrite
 */

import fs from 'node:fs'
import path from 'node:path'
import { v2 as cloudinary } from 'cloudinary'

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
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

interface UploadJob {
  absPath: string
  localPath: string
  publicId: string
  resourceType: 'image' | 'video'
}

interface ManifestEntry {
  localPath: string
  publicId: string
  resourceType: 'image' | 'video'
  secureUrl: string
  width: number
  height: number
  format: string
  bytes: number
}

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkFiles(full))
    } else if (entry.isFile()) {
      out.push(full)
    }
  }
  return out
}

function buildJobs(rootDir: string): UploadJob[] {
  const publicDir = path.join(rootDir, 'public')
  const files = [
    ...walkFiles(path.join(publicDir, 'images')),
    ...walkFiles(path.join(publicDir, 'videos')),
  ].sort()

  const jobs: UploadJob[] = []
  for (const absPath of files) {
    const relFromPublic = path.relative(publicDir, absPath).replace(/\\/g, '/')
    const localPath = `/${relFromPublic}`
    const ext = path.extname(relFromPublic).toLowerCase()
    const withoutExt = relFromPublic.slice(0, -ext.length)

    const isVideo = ext === '.mp4' || ext === '.webm'
    const resourceType: 'image' | 'video' = isVideo ? 'video' : 'image'

    let publicId: string
    if (withoutExt.startsWith('images/logo/')) {
      publicId = `green-and-young/brand/${withoutExt.slice('images/logo/'.length)}`
    } else if (withoutExt.startsWith('images/')) {
      publicId = `green-and-young/${withoutExt.slice('images/'.length)}`
    } else if (withoutExt.startsWith('videos/')) {
      publicId = `green-and-young/hero/${withoutExt.slice('videos/'.length)}`
    } else {
      publicId = `green-and-young/${withoutExt}`
    }

    jobs.push({ absPath, localPath, publicId, resourceType })
  }
  return jobs
}

async function runPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let nextIdx = 0

  async function next() {
    while (true) {
      const idx = nextIdx++
      if (idx >= items.length) break
      results[idx] = await worker(items[idx], idx)
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()))
  return results
}

async function main() {
  const rootDir = process.cwd()
  loadEnvFile(path.join(rootDir, '.env'))

  const dryRun = process.argv.includes('--dry-run')
  const overwrite = process.argv.includes('--overwrite')

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!dryRun && (!cloudName || !apiKey || !apiSecret)) {
    throw new Error('Missing CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET in .env')
  }

  cloudinary.config({
    cloud_name: cloudName || 'dry-run',
    api_key: apiKey || 'dry-run',
    api_secret: apiSecret || 'dry-run',
    secure: true,
  })

  const jobs = buildJobs(rootDir)
  console.log(`Found ${jobs.length} media assets to process (dryRun=${dryRun}, overwrite=${overwrite})`)

  if (dryRun) {
    for (const job of jobs) {
      console.log(`  [${job.resourceType.toUpperCase()}] ${job.localPath} -> ${job.publicId}`)
    }
    console.log(`Dry run complete: ${jobs.length} assets mapped.`)
    return
  }

  let completed = 0
  const manifestEntries = await runPool(jobs, 6, async (job): Promise<ManifestEntry> => {
    const res = await cloudinary.uploader.upload(job.absPath, {
      public_id: job.publicId,
      resource_type: job.resourceType,
      overwrite,
      unique_filename: false,
      use_filename: false,
    })
    completed += 1
    if (completed % 15 === 0 || completed === jobs.length) {
      console.log(`  Uploaded ${completed}/${jobs.length}: ${job.publicId}`)
    }
    return {
      localPath: job.localPath,
      publicId: res.public_id,
      resourceType: job.resourceType,
      secureUrl: res.secure_url,
      width: res.width ?? 0,
      height: res.height ?? 0,
      format: res.format ?? '',
      bytes: res.bytes ?? 0,
    }
  })

  const manifestPath = path.join(rootDir, 'docs', 'interior-studio', 'cloudinary-media-manifest.json')
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        cloudName,
        totalAssets: manifestEntries.length,
        assets: manifestEntries,
      },
      null,
      2
    ) + '\n',
    'utf8'
  )

  console.log(`Saved manifest with ${manifestEntries.length} assets to ${manifestPath}`)
}

main().catch((err) => {
  console.error('Cloudinary bulk upload failed:', err)
  process.exit(1)
})
