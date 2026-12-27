import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  createRoomCategory,
  listRoomCategories,
} from '@/lib/interior/repositories/room-categories'
import { createRoomCategorySchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rooms = await listRoomCategories({ activeOnly: false })
    return apiSuccess(rooms, { meta: { total: rooms.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const validated = createRoomCategorySchema.parse(rawBody)
    const created = await createRoomCategory(validated)

    await recordAdminAudit(admin, {
      action: 'ROOM_CATEGORY_CREATED',
      entityType: 'ROOM_CATEGORY',
      entityId: created.id,
      metadata: { slug: created.slug, name: created.name },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
