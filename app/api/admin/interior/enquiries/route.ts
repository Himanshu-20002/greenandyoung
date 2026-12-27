import type { NextRequest } from 'next/server'
import { requireAdminRole, SALES_ROLES } from '@/lib/admin-auth'
import { QUOTATION_STATUSES, type QuotationStatus } from '@/lib/interior/constants'
import { listQuotationRequests } from '@/lib/interior/repositories/quotations'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parsePagination,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(SALES_ROLES, request.headers)
    const sp = request.nextUrl.searchParams
    const { limit } = parsePagination(sp, { limit: 50, maxLimit: 200 })
    const statusParam = sp.get('status')?.trim().toUpperCase() || undefined
    const projectIdParam = sp.get('projectId')?.trim() || undefined

    if (statusParam && !QUOTATION_STATUSES.includes(statusParam as QuotationStatus)) {
      throw new InteriorApiError(400, 'VALIDATION_ERROR', 'Invalid quotation status filter.')
    }

    const items = await listQuotationRequests({
      status: statusParam as QuotationStatus | undefined,
      projectId: projectIdParam,
      limit,
    })

    return apiSuccess(items, { meta: { total: items.length, limit }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
