import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  getProductById,
  listProductImages,
  softDeleteProduct,
  updateProduct,
} from '@/lib/interior/repositories/products'
import { listProductOptions } from '@/lib/interior/repositories/product-options'
import { updateProductSchema } from '@/lib/interior/schemas'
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
    const product = await getProductById(id)
    if (!product) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Product not found.')
    }
    const [images, options] = await Promise.all([
      listProductImages(product.id),
      listProductOptions(product.id),
    ])
    return apiSuccess({ ...product, images, options }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const { id } = await context.params
    const rawBody = await parseJsonBody(request)
    const validated = updateProductSchema.parse(rawBody)
    const updated = await updateProduct(id, validated)

    await recordAdminAudit(admin, {
      action: 'PRODUCT_UPDATED',
      entityType: 'PRODUCT',
      entityId: updated.id,
      metadata: { updatedFields: Object.keys(validated) },
    })

    return apiSuccess(updated, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const { id } = await context.params
    const deleted = await softDeleteProduct(id)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Product not found.')
    }

    await recordAdminAudit(admin, {
      action: 'PRODUCT_DELETED',
      entityType: 'PRODUCT',
      entityId: id,
    })

    return apiSuccess({ id, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
