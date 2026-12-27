import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  createProductImage,
  getProductById,
  listProductImages,
} from '@/lib/interior/repositories/products'
import { createProductImageSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const { id } = await context.params
    const images = await listProductImages(id)
    return apiSuccess(images, { meta: { total: images.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const { id } = await context.params
    const product = await getProductById(id)
    if (!product) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Product not found.')
    }

    const rawBody = (await parseJsonBody(request)) as Record<string, unknown>
    const validated = createProductImageSchema.parse({
      ...rawBody,
      productId: product.id,
    })

    const created = await createProductImage(validated)

    await recordAdminAudit(admin, {
      action: 'PRODUCT_IMAGE_ADDED',
      entityType: 'PRODUCT_IMAGE',
      entityId: created.id,
      metadata: {
        productId: product.id,
        storageProvider: created.storageProvider ?? 'CLOUDINARY',
        staticAssetId: created.staticAssetId ?? null,
        isPrimary: created.isPrimary,
      },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
