import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import type { Role } from '@/lib/db-types'

export const ALL_ADMIN_ROLES: readonly Role[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'CATALOGUE_MANAGER',
  'SALES_MANAGER',
] as const

export const CATALOGUE_ROLES: readonly Role[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'CATALOGUE_MANAGER',
] as const

export const SALES_ROLES: readonly Role[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'SALES_MANAGER',
] as const

export const SUPER_ADMIN_ROLES: readonly Role[] = [
  'SUPER_ADMIN',
  'ADMIN',
] as const

export interface AuthenticatedAdmin {
  userId: string
  email: string
  name: string
  role: Role
}

export class AdminAuthError extends Error {
  readonly status: 401 | 403
  readonly code: 'UNAUTHORIZED' | 'FORBIDDEN'

  constructor(status: 401 | 403, code: 'UNAUTHORIZED' | 'FORBIDDEN', message: string) {
    super(message)
    this.name = 'AdminAuthError'
    this.status = status
    this.code = code
  }
}

function normalizeRole(rawRole: unknown): Role {
  if (
    rawRole === 'SUPER_ADMIN' ||
    rawRole === 'CATALOGUE_MANAGER' ||
    rawRole === 'SALES_MANAGER' ||
    rawRole === 'ADMIN' ||
    rawRole === 'DESIGNER' ||
    rawRole === 'PROJECT_ENGINEER' ||
    rawRole === 'CUSTOMER'
  ) {
    return rawRole
  }
  return 'CUSTOMER'
}

/**
 * Verifies the Better Auth session on the server using request headers.
 * Never trusts client-supplied user IDs, roles, or cookie presence alone.
 */
export async function getVerifiedAdminSession(
  reqHeaders?: Headers
): Promise<AuthenticatedAdmin | null> {
  const resolvedHeaders = reqHeaders ?? (await headers())
  const session = await auth.api.getSession({
    headers: resolvedHeaders,
  })

  if (!session?.user?.id || !session.user.email) {
    return null
  }

  const role = normalizeRole((session.user as { role?: unknown }).role)

  return {
    userId: String(session.user.id),
    email: String(session.user.email),
    name: session.user.name ? String(session.user.name) : String(session.user.email),
    role,
  }
}

/**
 * Requires an authenticated Better Auth session belonging to any permitted admin role.
 */
export async function requireAdminSession(
  reqHeaders?: Headers
): Promise<AuthenticatedAdmin> {
  const user = await getVerifiedAdminSession(reqHeaders)
  if (!user) {
    throw new AdminAuthError(401, 'UNAUTHORIZED', 'Authentication required.')
  }
  if (!ALL_ADMIN_ROLES.includes(user.role)) {
    throw new AdminAuthError(403, 'FORBIDDEN', 'Insufficient permissions.')
  }
  return user
}

/**
 * Requires an authenticated Better Auth session matching one of `allowedRoles`.
 */
export async function requireAdminRole(
  allowedRoles: readonly Role[],
  reqHeaders?: Headers
): Promise<AuthenticatedAdmin> {
  const user = await getVerifiedAdminSession(reqHeaders)
  if (!user) {
    throw new AdminAuthError(401, 'UNAUTHORIZED', 'Authentication required.')
  }
  if (!allowedRoles.includes(user.role)) {
    throw new AdminAuthError(403, 'FORBIDDEN', 'Insufficient permissions for this operation.')
  }
  return user
}

/**
 * Maps AdminAuthError to safe HTTP JSON responses for Next.js Route Handlers.
 */
export function toAdminAuthErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof AdminAuthError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status }
    )
  }
  return null
}
