import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  getFinishById,
  softDeleteFinish,
  updateFinish,
} from '@/lib/interior/repositories/finishes'
import { updateFinishSchema } from '@/lib/interior/schemas'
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
    const finish = await getFinishById(id)
    if (!finish) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Finish not found.')
    }
    return apiSuccess(finish, { noStore: true })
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
    const validated = updateFinishSchema.parse(rawBody)
    const updated = await updateFinish(id, validated)

    await recordAdminAudit(admin, {
      action: 'FINISH_UPDATED',
      entityType: 'FINISH',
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
    const deleted = await softDeleteFinish(id)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Finish not found.')
    }

    await recordAdminAudit(admin, {
      action: 'FINISH_DELETED',
      entityType: 'FINISH',
      entityId: id,
    })

    return apiSuccess({ id, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
