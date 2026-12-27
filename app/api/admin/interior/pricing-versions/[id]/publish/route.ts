import type { NextRequest } from 'next/server'
import { requireAdminRole, SUPER_ADMIN_ROLES } from '@/lib/admin-auth'
import { publishPricingVersion } from '@/lib/interior/repositories/pricing'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import { apiSuccess, handleInteriorApiError } from '@/lib/interior/api/responses'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminRole(SUPER_ADMIN_ROLES, request.headers)
    const { id } = await context.params

    const published = await publishPricingVersion(id, admin.userId)

    await recordAdminAudit(admin, {
      action: 'PRICING_VERSION_PUBLISHED',
      entityType: 'PRICING_VERSION',
      entityId: published.id,
      metadata: {
        name: published.name,
        versionNumber: published.versionNumber,
        effectiveFrom: published.effectiveFrom,
        effectiveTo: published.effectiveTo ?? null,
      },
    })

    return apiSuccess(published, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
