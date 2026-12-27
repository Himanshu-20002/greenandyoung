import type { NextRequest } from 'next/server'
import { requireAdminRole, SALES_ROLES } from '@/lib/admin-auth'
import { PROJECT_STATUSES, type ProjectStatus } from '@/lib/interior/constants'
import { listCustomerProjects } from '@/lib/interior/repositories/projects'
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
    const { page, limit, skip } = parsePagination(sp, { limit: 20, maxLimit: 100 })
    const statusParam = sp.get('status')?.trim().toUpperCase() || undefined

    if (statusParam && !PROJECT_STATUSES.includes(statusParam as ProjectStatus)) {
      throw new InteriorApiError(400, 'VALIDATION_ERROR', 'Invalid project status filter.')
    }

    const { items, total } = await listCustomerProjects({
      status: statusParam as ProjectStatus | undefined,
      limit,
      skip,
    })

    return apiSuccess(items, {
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      noStore: true,
    })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
