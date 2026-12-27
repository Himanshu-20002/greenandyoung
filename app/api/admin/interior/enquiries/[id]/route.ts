import type { NextRequest } from 'next/server'
import { requireAdminRole, SALES_ROLES } from '@/lib/admin-auth'
import type { QuotationStatus } from '@/lib/interior/constants'
import {
  getQuotationRequestById,
  updateQuotationStatus,
} from '@/lib/interior/repositories/quotations'
import { updateQuotationStatusSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

const ALLOWED_QUOTATION_TRANSITIONS: Record<QuotationStatus, readonly QuotationStatus[]> = {
  NEW: ['CONTACTED', 'SITE_VISIT_SCHEDULED', 'QUOTED', 'LOST'],
  CONTACTED: ['SITE_VISIT_SCHEDULED', 'QUOTED', 'WON', 'LOST'],
  SITE_VISIT_SCHEDULED: ['QUOTED', 'WON', 'LOST'],
  QUOTED: ['WON', 'LOST'],
  WON: [],
  LOST: ['CONTACTED'],
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminRole(SALES_ROLES, request.headers)
    const { id } = await context.params
    const enquiry = await getQuotationRequestById(id)
    if (!enquiry) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Quotation enquiry not found.')
    }
    return apiSuccess(enquiry, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminRole(SALES_ROLES, request.headers)
    const { id } = await context.params
    const rawBody = await parseJsonBody(request)
    const validated = updateQuotationStatusSchema.parse(rawBody)

    const existing = await getQuotationRequestById(id)
    if (!existing) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Quotation enquiry not found.')
    }

    if (existing.status !== validated.status) {
      const allowedNext = ALLOWED_QUOTATION_TRANSITIONS[existing.status] ?? []
      if (!allowedNext.includes(validated.status)) {
        throw new InteriorApiError(
          409,
          'INVALID_STATUS_TRANSITION',
          `Cannot transition quotation enquiry from ${existing.status} to ${validated.status}.`
        )
      }
    }

    // Only updates workflow status; frozenEstimateSnapshot is strictly immutable
    const updated = await updateQuotationStatus(id, validated)

    await recordAdminAudit(admin, {
      action: 'QUOTATION_STATUS_UPDATED',
      entityType: 'QUOTATION_REQUEST',
      entityId: updated.id,
      metadata: {
        previousStatus: existing.status,
        newStatus: updated.status,
      },
    })

    return apiSuccess(updated, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
