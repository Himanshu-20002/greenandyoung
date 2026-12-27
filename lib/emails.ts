import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key')

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function sanitizeEmailSubject(value: string, maxLen = 160): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen)
}

async function sendEmailWithRetry(payload: any, retries = 3, delay = 1000): Promise<any> {
  try {
    return await resend.emails.send(payload)
  } catch (error) {
    if (retries === 0) throw error
    const backoffDelay = delay * Math.pow(2, 3 - retries)
    console.warn(`Resend failed. Retrying in ${backoffDelay}ms... Errors remaining: ${retries}`)
    await new Promise(resolve => setTimeout(resolve, backoffDelay))
    return sendEmailWithRetry(payload, retries - 1, delay)
  }
}

export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.warn("RESEND_API_KEY is not defined. Email dispatch skipped.")
      return
    }
    await sendEmailWithRetry({
      from: 'Green & Young Interiors <onboarding@resend.dev>',
      to,
      subject,
      html,
    })
  } catch (error) {
    console.error("Resend delivery permanently failed after retries:", error)
  }
}

export function getBookingConfirmationTemplate(ref: string, name: string, packageName: string, date: string, time: string) {
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 8px;">
      <h2 style="color: #c5a85c; font-family: serif;">Your Consultation is Scheduled</h2>
      <p>Dear ${escapeHtml(name)},</p>
      <p>Thank you for booking with Green &amp; Young Interiors. Your design consultation has been registered successfully.</p>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
      <p><strong>Booking Reference:</strong> ${escapeHtml(ref)}</p>
      <p><strong>Selected Experience:</strong> ${escapeHtml(packageName)}</p>
      <p><strong>Scheduled Date:</strong> ${escapeHtml(date)}</p>
      <p><strong>Scheduled Time:</strong> ${escapeHtml(time)}</p>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
      <p style="color: #666; font-size: 12px;">If you need to change your appointment, please contact us at +91 9731732547.</p>
    </div>
  `
}

export function getAdminNotificationTemplate(ref: string, name: string, phone: string, email: string, packageName: string, date: string, time: string) {
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
      <h2>New Booking Registered</h2>
      <p>A new booking request has been submitted:</p>
      <hr />
      <p><strong>Reference:</strong> ${escapeHtml(ref)}</p>
      <p><strong>Customer:</strong> ${escapeHtml(name)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Experience:</strong> ${escapeHtml(packageName)}</p>
      <p><strong>Preferred Time:</strong> ${escapeHtml(date)} at ${escapeHtml(time)}</p>
      <hr />
      <p><a href="${escapeHtml(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')}/dashboard" style="background: #c5a85c; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Open Admin Dashboard</a></p>
    </div>
  `
}

export function getContactInquiryTemplate(name: string, email: string, subject: string, message: string) {
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
      <h2>New Customer Inquiry</h2>
      <p>A customer has reached out via the contact form:</p>
      <hr />
      <p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
      <p><strong>Subject:</strong> ${escapeHtml(subject || 'No Subject')}</p>
      <p><strong>Message:</strong></p>
      <p style="background: #f9f9f9; padding: 15px; border-radius: 4px; font-style: italic;">${escapeHtml(message)}</p>
    </div>
  `
}
