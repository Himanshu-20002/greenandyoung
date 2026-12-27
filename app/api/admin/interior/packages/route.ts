import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  createInteriorPackage,
  listInteriorPackages,
} from '@/lib/interior/repositories/packages'
import { createInteriorPackageSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const packages = await listInteriorPackages({ activeOnly: false })
    return apiSuccess(packages, { meta: { total: packages.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const validated = createInteriorPackageSchema.parse(rawBody)
    const created = await createInteriorPackage(validated)

    await recordAdminAudit(admin, {
      action: 'INTERIOR_PACKAGE_CREATED',
      entityType: 'INTERIOR_PACKAGE',
      entityId: created.id,
      metadata: { slug: created.slug, name: created.name },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
