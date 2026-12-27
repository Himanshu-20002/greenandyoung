import type { NextRequest } from 'next/server'
import {
  CATALOGUE_ROLES,
  requireAdminRole,
  SUPER_ADMIN_ROLES,
} from '@/lib/admin-auth'
import {
  createPricingRule,
  getPricingVersionById,
  listPricingRulesByVersion,
} from '@/lib/interior/repositories/pricing'
import { createPricingRuleSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const pricingVersionId = request.nextUrl.searchParams.get('pricingVersionId')?.trim()
    if (!pricingVersionId) {
      throw new InteriorApiError(
        400,
        'VALIDATION_ERROR',
        'pricingVersionId query parameter is required.'
      )
    }
    const rules = await listPricingRulesByVersion(pricingVersionId)
    return apiSuccess(rules, { meta: { total: rules.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const validated = createPricingRuleSchema.parse(rawBody)

    if (validated.status === 'APPROVED' && !SUPER_ADMIN_ROLES.includes(admin.role)) {
      throw new InteriorApiError(
        403,
        'FORBIDDEN',
        'Only Super Admin may create an already-approved pricing rule.'
      )
    }

    const version = await getPricingVersionById(validated.pricingVersionId)
    if (!version) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Target pricing version not found.')
    }
    if (version.status === 'PUBLISHED' || version.status === 'SUPERSEDED') {
      throw new InteriorApiError(
        409,
        'VERSION_IMMUTABLE',
        'Cannot add pricing rules to a published or superseded pricing version.'
      )
    }

    const created = await createPricingRule(validated)

    await recordAdminAudit(admin, {
      action: 'PRICING_RULE_CREATED',
      entityType: 'PRICING_RULE',
      entityId: created.id,
      metadata: {
        pricingVersionId: validated.pricingVersionId,
        productId: validated.productId,
        pricingMethod: created.pricingMethod,
        ratePaise: created.ratePaise,
        status: created.status,
      },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
