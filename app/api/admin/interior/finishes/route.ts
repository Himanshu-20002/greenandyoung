import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import { createFinish, listFinishes } from '@/lib/interior/repositories/finishes'
import { createFinishSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const compatibleMaterialId =
      request.nextUrl.searchParams.get('compatibleMaterialId')?.trim() || undefined
    const finishes = await listFinishes({ activeOnly: false, compatibleMaterialId })
    return apiSuccess(finishes, { meta: { total: finishes.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const validated = createFinishSchema.parse(rawBody)
    const created = await createFinish(validated)

    await recordAdminAudit(admin, {
      action: 'FINISH_CREATED',
      entityType: 'FINISH',
      entityId: created.id,
      metadata: { slug: created.slug, name: created.name },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
