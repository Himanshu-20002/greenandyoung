import type { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  CATALOGUE_ROLES,
  requireAdminRole,
  SUPER_ADMIN_ROLES,
} from '@/lib/admin-auth'
import {
  getPricingVersionById,
  listPricingRulesByVersion,
  updatePricingVersion,
} from '@/lib/interior/repositories/pricing'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

const patchPricingVersionPayloadSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    effectiveFrom: z.coerce.date().optional(),
    effectiveTo: z.coerce.date().optional().nullable(),
    notes: z.string().trim().max(1000).optional().nullable(),
    status: z.enum(['DRAFT', 'APPROVED']).optional(),
  })
  .strict()

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const { id } = await context.params
    const version = await getPricingVersionById(id)
    if (!version) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Pricing version not found.')
    }
    const rules = await listPricingRulesByVersion(version.id)
    return apiSuccess({ ...version, rules }, { noStore: true })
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
    const parsed = patchPricingVersionPayloadSchema.parse(rawBody)

    if (parsed.status === 'APPROVED' && !SUPER_ADMIN_ROLES.includes(admin.role)) {
      throw new InteriorApiError(
        403,
        'FORBIDDEN',
        'Only Super Admin may approve a pricing version.'
      )
    }

    const updated = await updatePricingVersion(id, {
      ...parsed,
      ...(parsed.status === 'APPROVED' ? { approvedBy: admin.userId } : {}),
    })

    await recordAdminAudit(admin, {
      action:
        parsed.status === 'APPROVED'
          ? 'PRICING_VERSION_APPROVED'
          : 'PRICING_VERSION_UPDATED',
      entityType: 'PRICING_VERSION',
      entityId: updated.id,
      metadata: { updatedFields: Object.keys(parsed), status: updated.status },
    })

    return apiSuccess(updated, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
