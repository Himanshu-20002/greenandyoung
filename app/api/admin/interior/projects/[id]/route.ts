import type { NextRequest } from 'next/server'
import { requireAdminRole, SALES_ROLES } from '@/lib/admin-auth'
import {
  getCustomerProjectById,
  listProjectRooms,
  listProjectSelections,
} from '@/lib/interior/repositories/projects'
import { getQuotationRequestByProjectId } from '@/lib/interior/repositories/quotations'
import { computeProjectEstimateById } from '@/lib/interior/api/estimate-service'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
} from '@/lib/interior/api/responses'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminRole(SALES_ROLES, request.headers)
    const { id } = await context.params

    const project = await getCustomerProjectById(id)
    if (!project) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Customer project not found.')
    }

    const [rooms, selections, estimate, quotation] = await Promise.all([
      listProjectRooms(project.id),
      listProjectSelections(project.id),
      computeProjectEstimateById(project.id),
      getQuotationRequestByProjectId(project.id),
    ])

    return apiSuccess(
      {
        project,
        rooms,
        selections,
        estimate,
        quotation,
      },
      { noStore: true }
    )
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
