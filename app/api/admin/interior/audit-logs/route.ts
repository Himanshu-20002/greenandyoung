import type { NextRequest } from 'next/server'
import { requireAdminRole, SUPER_ADMIN_ROLES } from '@/lib/admin-auth'
import { AUDIT_ENTITY_TYPES, type AuditEntityType } from '@/lib/interior/constants'
import { listAuditLogs } from '@/lib/interior/repositories/audit-logs'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parsePagination,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(SUPER_ADMIN_ROLES, request.headers)
    const sp = request.nextUrl.searchParams
    const { page, limit, skip } = parsePagination(sp, { limit: 50, maxLimit: 200 })

    const entityTypeParam = sp.get('entityType')?.trim().toUpperCase() || undefined
    const entityIdParam = sp.get('entityId')?.trim() || undefined
    const actorUserIdParam = sp.get('actorUserId')?.trim() || undefined
    const actionParam = sp.get('action')?.trim() || undefined

    if (
      entityTypeParam &&
      !AUDIT_ENTITY_TYPES.includes(entityTypeParam as AuditEntityType)
    ) {
      throw new InteriorApiError(400, 'VALIDATION_ERROR', 'Invalid audit entityType filter.')
    }

    const { items, total } = await listAuditLogs({
      entityType: entityTypeParam as AuditEntityType | undefined,
      entityId: entityIdParam,
      actorUserId: actorUserIdParam,
      action: actionParam,
      limit,
      skip,
    })

    return apiSuccess(items, {
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      noStore: true,
    })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
