import { NextResponse } from 'next/server'
import { z } from 'zod'
import { uploadImageAsset } from '@/lib/cloudinary'
import { requireAdminRole, CATALOGUE_ROLES, toAdminAuthErrorResponse } from '@/lib/admin-auth'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const ALLOWED_FOLDER_MAP: Record<string, string> = {
  'before-after': 'green-and-young/transformations',
  gallery: 'green-and-young/gallery',
  'hero-bg': 'green-and-young/hero-bg',
  'hero-frame': 'green-and-young/hero-frame',
  portfolio: 'green-and-young/portfolio',
  'hero-packages': 'green-and-young/hero-packages',
  settings: 'green-and-young/settings',
  general: 'green-and-young/general',
  interiors: 'green-and-young/interiors',
  intelligence: 'green-and-young/intelligence',
  awards: 'green-and-young/awards',
  'interior-hero': 'green-and-young/interior-studio/hero',
  'interior-rooms': 'green-and-young/interior-studio/rooms',
  'interior-products': 'green-and-young/interior-studio/products',
  'interior-materials': 'green-and-young/interior-studio/materials',
  'interior-finishes': 'green-and-young/interior-studio/finishes',
}

const DATA_URL_REGEX = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/

const jsonUploadSchema = z.object({
  file: z.string().min(1, 'File payload is required'),
  folder: z.string().trim().max(64).optional(),
})

function resolveSafeFolder(rawFolder?: string | null): string | null {
  if (!rawFolder || rawFolder.trim() === '') {
    return ALLOWED_FOLDER_MAP.general
  }
  const key = rawFolder.trim().toLowerCase()
  return ALLOWED_FOLDER_MAP[key] ?? null
}

function estimateBase64Bytes(base64Payload: string): number {
  const padding = base64Payload.endsWith('==') ? 2 : base64Payload.endsWith('=') ? 1 : 0
  return Math.floor((base64Payload.length * 3) / 4) - padding
}

export async function POST(request: Request) {
  try {
    // 1. Require verified Better Auth admin session with catalogue permissions
    await requireAdminRole(CATALOGUE_ROLES, request.headers)

    const contentType = request.headers.get('content-type') || ''
    let dataUri: string
    let safeFolder: string | null

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const fileEntry = formData.get('file')
      const folderEntry = formData.get('folder')

      if (!(fileEntry instanceof File)) {
        return NextResponse.json({ error: 'A valid image file is required.' }, { status: 400 })
      }

      if (!ALLOWED_MIME_TYPES.has(fileEntry.type)) {
        return NextResponse.json(
          { error: 'Unsupported file format. Allowed formats: JPEG, PNG, WebP.' },
          { status: 400 }
        )
      }

      if (fileEntry.size <= 0 || fileEntry.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: 'File size must be greater than 0 and at most 10 MB.' },
          { status: 413 }
        )
      }

      safeFolder = resolveSafeFolder(typeof folderEntry === 'string' ? folderEntry : null)
      if (!safeFolder) {
        return NextResponse.json({ error: 'Invalid upload destination.' }, { status: 400 })
      }

      const arrayBuffer = await fileEntry.arrayBuffer()
      const base64 = Buffer.from(arrayBuffer).toString('base64')
      dataUri = `data:${fileEntry.type};base64,${base64}`
    } else if (contentType.includes('application/json')) {
      const rawBody = await request.json().catch(() => null)
      const parsed = jsonUploadSchema.safeParse(rawBody)

      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid upload request payload.' }, { status: 400 })
      }

      safeFolder = resolveSafeFolder(parsed.data.folder)
      if (!safeFolder) {
        return NextResponse.json({ error: 'Invalid upload destination.' }, { status: 400 })
      }

      const match = DATA_URL_REGEX.exec(parsed.data.file)
      if (!match) {
        return NextResponse.json(
          { error: 'Invalid image payload. Allowed formats: JPEG, PNG, WebP base64 data URLs.' },
          { status: 400 }
        )
      }

      const mimeType = match[1]
      const base64Body = match[2]

      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return NextResponse.json(
          { error: 'Unsupported file format. Allowed formats: JPEG, PNG, WebP.' },
          { status: 400 }
        )
      }

      const decodedSize = estimateBase64Bytes(base64Body)
      if (decodedSize <= 0 || decodedSize > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: 'File size must be greater than 0 and at most 10 MB.' },
          { status: 413 }
        )
      }

      dataUri = parsed.data.file
    } else {
      return NextResponse.json(
        { error: 'Unsupported Content-Type. Use multipart/form-data or application/json.' },
        { status: 415 }
      )
    }

    const asset = await uploadImageAsset(dataUri, safeFolder)
    return NextResponse.json({
      url: asset.secureUrl,
      publicId: asset.publicId,
      width: asset.width,
      height: asset.height,
    })
  } catch (error: unknown) {
    const authRes = toAdminAuthErrorResponse(error)
    if (authRes) return authRes
    console.error('[Upload API] Upload failed:', error)
    return NextResponse.json({ error: 'Image upload failed. Please try again.' }, { status: 500 })
  }
}
