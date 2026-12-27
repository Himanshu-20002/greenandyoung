import React from 'react'
import { redirect } from 'next/navigation'
import { ALL_ADMIN_ROLES, getVerifiedAdminSession } from '@/lib/admin-auth'

export default async function AdminInteriorProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getVerifiedAdminSession()

  if (!session) {
    redirect('/auth')
  }

  if (!ALL_ADMIN_ROLES.includes(session.role)) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl border border-border bg-card text-center space-y-3">
        <h1 className="font-serif text-2xl font-bold text-foreground">Access Restricted</h1>
        <p className="text-sm text-muted-foreground">
          Your account role ({session.role}) does not have permission to access Smart Interior
          Studio administration.
        </p>
      </div>
    )
  }

  return <div className="space-y-6">{children}</div>
}
