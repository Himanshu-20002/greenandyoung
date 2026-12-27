import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import {
  createPricingVersion,
  listPricingVersions,
} from '@/lib/interior/repositories/pricing'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

const createDraftPricingVersionPayloadSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    versionNumber: z.number().int().min(1).max(100_000),
    effectiveFrom: z.coerce.date(),
    effectiveTo: z.coerce.date().optional().nullable(),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .strict()

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const versions = await listPricingVersions()
    return apiSuccess(versions, { meta: { total: versions.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const parsed = createDraftPricingVersionPayloadSchema.parse(rawBody)

    if (parsed.effectiveTo && parsed.effectiveTo.getTime() < parsed.effectiveFrom.getTime()) {
      throw new InteriorApiError(
        400,
        'VALIDATION_ERROR',
        'effectiveTo must be on or after effectiveFrom.'
      )
    }

    // All newly created versions start strictly in DRAFT status
    const created = await createPricingVersion({
      name: parsed.name,
      versionNumber: parsed.versionNumber,
      status: 'DRAFT',
      effectiveFrom: parsed.effectiveFrom,
      effectiveTo: parsed.effectiveTo ?? null,
      createdBy: admin.userId,
      notes: parsed.notes ?? null,
    })

    await recordAdminAudit(admin, {
      action: 'PRICING_VERSION_CREATED',
      entityType: 'PRICING_VERSION',
      entityId: created.id,
      metadata: { name: created.name, versionNumber: created.versionNumber },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
