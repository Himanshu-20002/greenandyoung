import { NextResponse } from 'next/server'
import { db } from '@/lib/mongodb'
import { toObjectId } from '@/lib/db-helpers'
import { requireAdminRole, SALES_ROLES, toAdminAuthErrorResponse } from '@/lib/admin-auth'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminRole(SALES_ROLES, request.headers)
    const { id } = await params
    const json = await request.json()
    const { status } = json

    if (!status || typeof status !== 'string') {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    const queryId = toObjectId(id)
    await db.collection('appointments').updateOne(
      { $or: [{ _id: queryId }, { id }] },
      { $set: { status, updatedAt: new Date() } }
    )

    return NextResponse.json({ success: true, id, status })
  } catch (error: unknown) {
    const authRes = toAdminAuthErrorResponse(error)
    if (authRes) return authRes
    console.error('API Single Appointment PATCH Error:', error)
    return NextResponse.json({ error: 'Failed to update appointment.' }, { status: 500 })
  }
}
