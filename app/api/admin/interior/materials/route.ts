import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import { createMaterial, listMaterials } from '@/lib/interior/repositories/materials'
import { createMaterialSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const materials = await listMaterials({ activeOnly: false })
    return apiSuccess(materials, { meta: { total: materials.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const validated = createMaterialSchema.parse(rawBody)
    const created = await createMaterial(validated)

    await recordAdminAudit(admin, {
      action: 'MATERIAL_CREATED',
      entityType: 'MATERIAL',
      entityId: created.id,
      metadata: { slug: created.slug, category: created.category },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
