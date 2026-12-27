import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  getInteriorPackageById,
  listPackageInclusions,
  softDeleteInteriorPackage,
  updateInteriorPackage,
} from '@/lib/interior/repositories/packages'
import { updateInteriorPackageSchema } from '@/lib/interior/schemas'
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
    const pkg = await getInteriorPackageById(id)
    if (!pkg) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Interior package not found.')
    }
    const inclusions = await listPackageInclusions(pkg.id)
    return apiSuccess({ ...pkg, inclusions }, { noStore: true })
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
    const validated = updateInteriorPackageSchema.parse(rawBody)
    const updated = await updateInteriorPackage(id, validated)

    await recordAdminAudit(admin, {
      action: 'INTERIOR_PACKAGE_UPDATED',
      entityType: 'INTERIOR_PACKAGE',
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
    const deleted = await softDeleteInteriorPackage(id)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Interior package not found.')
    }

    await recordAdminAudit(admin, {
      action: 'INTERIOR_PACKAGE_DELETED',
      entityType: 'INTERIOR_PACKAGE',
      entityId: id,
    })

    return apiSuccess({ id, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
