import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { SALES_ROLES } from '@/lib/admin-auth'
import {
  mongoObjectIdSchema,
  positiveQuantitySchema,
  roomDimensionsSchema,
} from '@/lib/interior/schemas'
import {
  computeProjectEstimateById,
  computeSingleProductEstimate,
} from '@/lib/interior/api/estimate-service'
import { requireProjectAccess } from '@/lib/interior/api/guest-auth'
import {
  apiSuccess,
  handleInteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

const singleProductEstimateSchema = z
  .object({
    mode: z.literal('SINGLE_PRODUCT'),
    selection: z
      .object({
        productId: mongoObjectIdSchema,
        materialId: mongoObjectIdSchema.optional().nullable(),
        finishId: mongoObjectIdSchema.optional().nullable(),
        selectedOptionIds: z.array(mongoObjectIdSchema).max(20).optional().default([]),
        dimensions: roomDimensionsSchema.optional().nullable(),
        quantity: positiveQuantitySchema.optional(),
      })
      .strict(),
  })
  .strict()

const projectEstimateSchema = z
  .object({
    mode: z.literal('PROJECT'),
    projectId: mongoObjectIdSchema,
  })
  .strict()

const estimateRequestSchema = z.discriminatedUnion('mode', [
  singleProductEstimateSchema,
  projectEstimateSchema,
])

export async function POST(request: NextRequest) {
  try {
    const rawBody = await parseJsonBody(request)
    const parsed = estimateRequestSchema.parse(rawBody)

    if (parsed.mode === 'SINGLE_PRODUCT') {
      const estimate = await computeSingleProductEstimate(parsed.selection)
      return apiSuccess(estimate, { noStore: true })
    }

    // Mode B: Authorised project estimate
    const { project } = await requireProjectAccess(parsed.projectId, request, {
      allowAdminRoles: SALES_ROLES,
    })

    const estimate = await computeProjectEstimateById(project.id)
    return apiSuccess(estimate, { noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
