import type { NextRequest } from 'next/server'
import {
  CATALOGUE_ROLES,
  requireAdminRole,
  SUPER_ADMIN_ROLES,
} from '@/lib/admin-auth'
import {
  getPricingRuleById,
  getPricingVersionById,
  softDeletePricingRule,
  updatePricingRule,
} from '@/lib/interior/repositories/pricing'
import { updatePricingRuleSchema } from '@/lib/interior/schemas'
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
    const rule = await getPricingRuleById(id)
    if (!rule) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Pricing rule not found.')
    }
    return apiSuccess(rule, { noStore: true })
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
    const validated = updatePricingRuleSchema.parse(rawBody)

    if (validated.status === 'APPROVED' && !SUPER_ADMIN_ROLES.includes(admin.role)) {
      throw new InteriorApiError(
        403,
        'FORBIDDEN',
        'Only Super Admin may approve a pricing rule.'
      )
    }

    const existing = await getPricingRuleById(id)
    if (!existing) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Pricing rule not found.')
    }

    const version = await getPricingVersionById(existing.pricingVersionId.toString())
    if (version && (version.status === 'PUBLISHED' || version.status === 'SUPERSEDED')) {
      throw new InteriorApiError(
        409,
        'VERSION_IMMUTABLE',
        'Cannot modify pricing rules belonging to a published or superseded pricing version.'
      )
    }

    const updated = await updatePricingRule(id, validated)

    await recordAdminAudit(admin, {
      action:
        validated.status === 'APPROVED' ? 'PRICING_RULE_APPROVED' : 'PRICING_RULE_UPDATED',
      entityType: 'PRICING_RULE',
      entityId: updated.id,
      metadata: { updatedFields: Object.keys(validated), status: updated.status },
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

    const existing = await getPricingRuleById(id)
    if (!existing) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Pricing rule not found.')
    }

    const version = await getPricingVersionById(existing.pricingVersionId.toString())
    if (version && (version.status === 'PUBLISHED' || version.status === 'SUPERSEDED')) {
      throw new InteriorApiError(
        409,
        'VERSION_IMMUTABLE',
        'Cannot delete pricing rules belonging to a published or superseded pricing version.'
      )
    }

    const deleted = await softDeletePricingRule(id)
    if (!deleted) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Pricing rule not found.')
    }

    await recordAdminAudit(admin, {
      action: 'PRICING_RULE_DELETED',
      entityType: 'PRICING_RULE',
      entityId: id,
    })

    return apiSuccess({ id, deleted: true }, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
