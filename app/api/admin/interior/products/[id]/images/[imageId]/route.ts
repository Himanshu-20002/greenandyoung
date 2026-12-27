import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import { softDeleteProductImage } from '@/lib/interior/repositories/products'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
} from '@/lib/interior/api/responses'

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const { id, imageId } = await context.params
    const deleted = await softDeleteProductImage(id, imageId)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Product image not found.')
    }

    await recordAdminAudit(admin, {
      action: 'PRODUCT_IMAGE_DELETED',
      entityType: 'PRODUCT_IMAGE',
      entityId: imageId,
      metadata: { productId: id },
    })

    return apiSuccess({ id: imageId, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
