import { NextResponse } from 'next/server'
import { db } from '@/lib/mongodb'
import { toObjectId, normalizeDoc } from '@/lib/db-helpers'
import { sendEmail, escapeHtml, sanitizeEmailSubject } from '@/lib/emails'
import { requireAdminRole, SALES_ROLES, toAdminAuthErrorResponse } from '@/lib/admin-auth'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdminRole(SALES_ROLES, request.headers)
    const { id } = await params
    const json = await request.json()
    const { status, notes } = json

    if (!status || typeof status !== 'string') {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    const queryId = toObjectId(id)
    const historyItem = {
      status,
      changedBy: admin.email,
      notes: typeof notes === 'string' ? notes.slice(0, 1000) : '',
      createdAt: new Date(),
    }

    await db.collection('bookings').updateOne(
      { $or: [{ _id: queryId }, { id }] },
      {
        $set: { status, updatedAt: new Date() },
        $push: { statusHistory: historyItem as any },
      }
    )

    const updatedBooking = await db.collection('bookings').findOne({
      $or: [{ _id: queryId }, { id }],
    })

    if (updatedBooking) {
      const safeCustomerName = escapeHtml(updatedBooking.customerName || 'Valued Client')
      const safePreferredDate = escapeHtml(new Date(updatedBooking.preferredDate).toDateString())
      const safePreferredTime = escapeHtml(updatedBooking.preferredTime || '')
      const safePackageTitle = escapeHtml(updatedBooking.packageTitle || 'turnkey interior')

      if (status === 'CONFIRMED' && updatedBooking.email) {
        await sendEmail({
          to: updatedBooking.email,
          subject: sanitizeEmailSubject(`Your Consultation is Confirmed! [${updatedBooking.bookingReference || ''}]`),
          html: `<p>Dear ${safeCustomerName}, your design consultation has been confirmed by our specialists for ${safePreferredDate} at ${safePreferredTime}. We look forward to welcoming you!</p>`,
        }).catch(err => console.error('Email failed:', err))
      } else if (status === 'COMPLETED' && updatedBooking.email) {
        await sendEmail({
          to: updatedBooking.email,
          subject: sanitizeEmailSubject(`How was your Green & Young Interiors experience?`),
          html: `<p>Dear ${safeCustomerName}, we hope you loved your ${safePackageTitle} experience. Please share your feedback on our site!</p>`,
        }).catch(err => console.error('Email failed:', err))
      }
    }

    return NextResponse.json(normalizeDoc(updatedBooking))
  } catch (error: unknown) {
    const authRes = toAdminAuthErrorResponse(error)
    if (authRes) return authRes
    console.error('[Bookings PATCH] Error:', error)
    return NextResponse.json({ error: 'Failed to update booking.' }, { status: 500 })
  }
}
