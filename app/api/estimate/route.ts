import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getDb } from '@/lib/mongodb'
import { sendEmail } from '@/lib/emails'

const estimateRequestSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(100, 'Name must be 100 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .min(8, 'Please enter a valid phone or WhatsApp number.')
    .max(20, 'Phone number must be 20 characters or fewer.')
    .regex(/^[+\d][\d\s\-()]{7,19}$/, 'Please enter a valid phone or WhatsApp number.'),
  email: z
    .union([z.string().trim().email('Please enter a valid email address.').max(160), z.literal('')])
    .optional()
    .nullable(),
  propertyName: z.string().trim().max(150, 'Property name is too long.').optional().nullable(),
  propertyType: z.string().trim().min(1).max(80).optional(),
  location: z.string().trim().min(1).max(120).optional(),
  notes: z.string().trim().max(1000, 'Notes must be 1000 characters or fewer.').optional().nullable(),
  carpetAreaSqft: z.number().finite().positive().max(100_000).optional(),
})

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeHeaderValue(value: string, maxLen: number): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen)
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => null)
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    const parsed = estimateRequestSchema.safeParse(rawBody)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Please check the submitted fields.'
      return NextResponse.json(
        { error: firstIssue, fieldErrors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const data = parsed.data

    const newLead = {
      fullName: data.fullName,
      phone: data.phone,
      email: data.email && data.email.length > 0 ? data.email : null,
      propertyName: data.propertyName && data.propertyName.length > 0 ? data.propertyName : null,
      propertyType: data.propertyType || '3 BHK Luxury',
      location: data.location || 'Noida & Delhi NCR',
      notes: data.notes && data.notes.length > 0 ? data.notes : null,
      carpetAreaSqft: data.carpetAreaSqft ?? null,
      source: 'Luxury Bottom Sheet Estimate',
      read: false,
      status: 'NEW_LEAD',
      createdAt: new Date(),
    }

    const db = await getDb()
    const result = await db.collection('inquiries').insertOne(newLead)

    // Non-fatal HTML-escaped email notification
    try {
      const safeName = escapeHtml(newLead.fullName)
      const safePhone = escapeHtml(newLead.phone)
      const safeEmail = escapeHtml(newLead.email || 'N/A')
      const safeProperty = escapeHtml(newLead.propertyName || 'N/A')
      const safeType = escapeHtml(newLead.propertyType)
      const safeLocation = escapeHtml(newLead.location)
      const safeNotes = escapeHtml(newLead.notes || 'None specified')

      const emailBody = `
        <div style="font-family: sans-serif; color: #1c1917; padding: 20px;">
          <h2 style="color: #c5a880;">New Bespoke Design Estimate Request</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Phone:</strong> ${safePhone}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Society / Property:</strong> ${safeProperty}</p>
          <p><strong>Configuration:</strong> ${safeType}</p>
          <p><strong>Location:</strong> ${safeLocation}</p>
          <p><strong>Aspirations / Notes:</strong> ${safeNotes}</p>
          <hr style="border: 0; border-top: 1px solid #e5e5e5; margin: 20px 0;" />
          <p style="font-size: 12px; color: #78716c;">Green &amp; Young Luxury Turnkey Interiors Desk</p>
        </div>
      `
      const subject = sanitizeHeaderValue(
        `New Design Request: ${newLead.fullName} (${newLead.propertyType})`,
        160
      )

      await sendEmail({
        to: process.env.ADMIN_EMAIL || 'info@greenandyoung.in',
        subject,
        html: emailBody,
      })
    } catch (emailErr) {
      console.warn('[Estimate] Email alert error (non-fatal):', emailErr)
    }

    return NextResponse.json({
      success: true,
      leadId: result.insertedId.toString(),
    })
  } catch (error: unknown) {
    console.error('[Estimate] Submission failed:', error)
    return NextResponse.json(
      { error: 'Unable to submit estimate request right now. Please try again.' },
      { status: 500 }
    )
  }
}
