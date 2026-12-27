import type { NextRequest } from 'next/server'
import { escapeHtml, sanitizeEmailSubject, sendEmail } from '@/lib/emails'
import {
  listProjectRooms,
  listProjectSelections,
  lockProjectForQuotation,
} from '@/lib/interior/repositories/projects'
import {
  createQuotationRequest,
  getQuotationRequestByProjectId,
} from '@/lib/interior/repositories/quotations'
import { createQuotationRequestSchema } from '@/lib/interior/schemas'
import { computeProjectEstimateById } from '@/lib/interior/api/estimate-service'
import { requireProjectAccess } from '@/lib/interior/api/guest-auth'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

function formatPaiseAsInr(paise: number | null): string {
  if (paise === null) return 'Quotation Required'
  const rupees = paise / 100
  return `INR ${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function buildQuotationReference(projectCode: string): string {
  return `QT-${projectCode.replace(/^GY-/, '')}`
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await parseJsonBody(request)
    const validated = createQuotationRequestSchema.parse(rawBody)

    const { project } = await requireProjectAccess(validated.projectId, request)

    // Idempotent handling if project was already submitted
    if (project.status === 'QUOTATION_SUBMITTED') {
      const existing = await getQuotationRequestByProjectId(project.id)
      if (existing) {
        return apiSuccess(
          {
            quotation: existing,
            quotationReference: buildQuotationReference(project.projectCode),
            projectStatus: project.status,
            idempotent: true,
          },
          { status: 200, noStore: true }
        )
      }
      throw new InteriorApiError(
        409,
        'PROJECT_ALREADY_SUBMITTED',
        'A quotation has already been submitted for this project.'
      )
    }

    if (project.status === 'ARCHIVED') {
      throw new InteriorApiError(
        409,
        'PROJECT_LOCKED',
        'Archived projects cannot be submitted for quotation.'
      )
    }

    const [rooms, selections] = await Promise.all([
      listProjectRooms(project.id),
      listProjectSelections(project.id),
    ])

    if (rooms.length === 0 || selections.length === 0) {
      throw new InteriorApiError(
        400,
        'EMPTY_PROJECT',
        'Please select at least one room and one product before requesting a quotation.'
      )
    }

    // Re-run authoritative server-side pricing engine immediately before freezing
    const frozenAt = new Date()
    const estimate = await computeProjectEstimateById(project.id, frozenAt)

    // Atomic conditional lock prevents duplicate submissions under concurrent requests
    const lockedProject = await lockProjectForQuotation(project.id)
    if (!lockedProject) {
      const existing = await getQuotationRequestByProjectId(project.id)
      if (existing) {
        return apiSuccess(
          {
            quotation: existing,
            quotationReference: buildQuotationReference(project.projectCode),
            projectStatus: 'QUOTATION_SUBMITTED',
            idempotent: true,
          },
          { status: 200, noStore: true }
        )
      }
      throw new InteriorApiError(
        409,
        'PROJECT_ALREADY_SUBMITTED',
        'This project has already been submitted for quotation.'
      )
    }

    const quotationReference = buildQuotationReference(lockedProject.projectCode)

    const frozenEstimateSnapshot: Record<string, unknown> = {
      quotationReference,
      projectCode: lockedProject.projectCode,
      frozenAt: frozenAt.toISOString(),
      propertyDetails: lockedProject.propertyDetails,
      rooms: rooms.map((r) => ({
        id: r.id,
        roomCategoryId: r.roomCategoryId.toString(),
        customName: r.customName ?? null,
        dimensions: r.dimensions ?? null,
      })),
      selections: selections.map((s) => ({
        id: s.id,
        projectRoomId: s.projectRoomId.toString(),
        productId: s.productId.toString(),
        materialId: s.materialId?.toString() ?? null,
        finishId: s.finishId?.toString() ?? null,
        selectedColour: s.selectedColour ?? null,
        selectedOptionIds: s.selectedOptionIds.map((oid) => oid.toString()),
        dimensions: s.dimensions ?? null,
        quantity: s.quantity,
        notes: s.notes ?? null,
      })),
      estimate,
    }

    const quotation = await createQuotationRequest(validated, frozenEstimateSnapshot)

    // Non-fatal HTML-escaped admin notification email
    const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL
    if (adminEmail) {
      const subject = sanitizeEmailSubject(
        `New Interior Studio Quotation: ${quotationReference} (${validated.customerName})`
      )
      const html = `
        <div style="font-family: sans-serif; max-width: 640px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
          <h2 style="color: #8b7355;">New Smart Interior Studio Quotation Request</h2>
          <p><strong>Reference:</strong> ${escapeHtml(quotationReference)}</p>
          <p><strong>Project Code:</strong> ${escapeHtml(lockedProject.projectCode)}</p>
          <p><strong>Customer:</strong> ${escapeHtml(validated.customerName)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(validated.phone)}</p>
          <p><strong>Email:</strong> ${escapeHtml(validated.email || 'Not provided')}</p>
          <p><strong>Preferred Contact:</strong> ${escapeHtml(validated.preferredContactMethod)}</p>
          <p><strong>Property:</strong> ${escapeHtml(lockedProject.propertyDetails.bhkConfig)} ${escapeHtml(lockedProject.propertyDetails.propertyType)} — ${escapeHtml(lockedProject.propertyDetails.carpetAreaSqft)} sq.ft (${escapeHtml(lockedProject.propertyDetails.city)})</p>
          <p><strong>Estimate Status:</strong> ${escapeHtml(estimate.status)}</p>
          <p><strong>Indicative Estimate Total:</strong> ${escapeHtml(formatPaiseAsInr(estimate.estimatedTotalPaise))}</p>
          <p><strong>Selected Items:</strong> ${escapeHtml(selections.length)}</p>
          ${validated.notes ? `<p><strong>Notes:</strong> ${escapeHtml(validated.notes)}</p>` : ''}
          <hr style="border: 0; border-top: 1px solid #eee; margin: 16px 0;" />
          <p style="font-size: 12px; color: #666;">${escapeHtml(estimate.disclaimer)}</p>
        </div>
      `
      // Fire-and-forget safe wrapper: email errors must never fail quotation persistence
      await sendEmail({ to: adminEmail, subject, html }).catch((err) => {
        console.error('[interior-quotation] Notification email failed:', err)
      })
    }

    return apiSuccess(
      {
        quotation,
        quotationReference,
        projectStatus: lockedProject.status,
        idempotent: false,
      },
      { status: 201, noStore: true }
    )
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
