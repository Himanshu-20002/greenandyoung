import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  getRoomCategoryById,
  softDeleteRoomCategory,
  updateRoomCategory,
} from '@/lib/interior/repositories/room-categories'
import { updateRoomCategorySchema } from '@/lib/interior/schemas'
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
    const room = await getRoomCategoryById(id)
    if (!room) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Room category not found.')
    }
    return apiSuccess(room, { noStore: true })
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
    const validated = updateRoomCategorySchema.parse(rawBody)
    const updated = await updateRoomCategory(id, validated)

    await recordAdminAudit(admin, {
      action: 'ROOM_CATEGORY_UPDATED',
      entityType: 'ROOM_CATEGORY',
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
    const deleted = await softDeleteRoomCategory(id)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Room category not found.')
    }

    await recordAdminAudit(admin, {
      action: 'ROOM_CATEGORY_DELETED',
      entityType: 'ROOM_CATEGORY',
      entityId: id,
    })

    return apiSuccess({ id, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
