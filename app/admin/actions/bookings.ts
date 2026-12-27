'use server'

import { db } from '@/lib/mongodb'
import { toObjectId, normalizeDoc } from '@/lib/db-helpers'
import { sendEmail, escapeHtml, sanitizeEmailSubject } from '@/lib/emails'
import { revalidatePath } from 'next/cache'
import { requireAdminRole, SALES_ROLES } from '@/lib/admin-auth'

export async function updateBookingStatusAction(id: string, status: string, notes?: string) {
  try {
    const admin = await requireAdminRole(SALES_ROLES)
    const queryId = toObjectId(id)
    const historyItem = {
      status,
      changedBy: admin.email,
      notes: notes || `Status updated to ${status} via Server Action.`,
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

    revalidatePath('/admin/bookings')
    revalidatePath('/admin')
    return { success: true, booking: normalizeDoc(updatedBooking) }
  } catch (error: any) {
    return { success: false, error: error.message || 'Status update failed.' }
  }
}

export async function deleteBookingAction(id: string) {
  try {
    await requireAdminRole(SALES_ROLES)
    const queryId = toObjectId(id)
    await db.collection('bookings').deleteOne({
      $or: [{ _id: queryId }, { id }],
    })
    revalidatePath('/admin/bookings')
    revalidatePath('/admin')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || 'Deletion failed.' }
  }
}
