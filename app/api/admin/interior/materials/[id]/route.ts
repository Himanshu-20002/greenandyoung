import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  getMaterialById,
  softDeleteMaterial,
  updateMaterial,
} from '@/lib/interior/repositories/materials'
import { updateMaterialSchema } from '@/lib/interior/schemas'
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
    const material = await getMaterialById(id)
    if (!material) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Material not found.')
    }
    return apiSuccess(material, { noStore: true })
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
    const validated = updateMaterialSchema.parse(rawBody)
    const updated = await updateMaterial(id, validated)

    await recordAdminAudit(admin, {
      action: 'MATERIAL_UPDATED',
      entityType: 'MATERIAL',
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
    const deleted = await softDeleteMaterial(id)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Material not found.')
    }

    await recordAdminAudit(admin, {
      action: 'MATERIAL_DELETED',
      entityType: 'MATERIAL',
      entityId: id,
    })

    return apiSuccess({ id, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
