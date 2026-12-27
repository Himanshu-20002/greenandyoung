import type { NextRequest, NextResponse } from 'next/server'
import { getVerifiedAdminSession, type AuthenticatedAdmin } from '@/lib/admin-auth'
import type { Role } from '@/lib/db-types'
import {
  getCustomerProjectAuthRecord,
  getCustomerProjectById,
} from '@/lib/interior/repositories/projects'
import {
  isValidGuestProjectTokenFormat,
  verifyGuestProjectToken,
} from '@/lib/interior/security/guest-project-token'
import type { PublicCustomerProjectRecord } from '@/lib/interior/types'
import { InteriorApiError } from './responses'

export const GUEST_COOKIE_NAME = 'gy_studio_token'
export const GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 days

/**
 * Sets the HttpOnly guest project token cookie scoped strictly to `/api/interior`.
 * Raw token must NEVER be logged or returned in JSON response bodies.
 */
export function attachGuestProjectCookie(response: NextResponse, rawGuestToken: string): void {
  response.cookies.set({
    name: GUEST_COOKIE_NAME,
    value: rawGuestToken,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/interior',
    maxAge: GUEST_COOKIE_MAX_AGE_SECONDS,
  })
}

/**
 * Extracts a presented guest token from the HttpOnly cookie first,
 * falling back to `X-Project-Token` header for non-browser API clients.
 */
export function extractGuestTokenFromRequest(request: NextRequest): string | null {
  const fromCookie = request.cookies.get(GUEST_COOKIE_NAME)?.value
  if (fromCookie && fromCookie.trim().length > 0) {
    return fromCookie.trim()
  }

  const fromHeader = request.headers.get('x-project-token')
  if (fromHeader && fromHeader.trim().length > 0) {
    return fromHeader.trim()
  }

  return null
}

export interface ProjectAccessResult {
  project: PublicCustomerProjectRecord
  accessMode: 'GUEST' | 'ADMIN'
  admin?: AuthenticatedAdmin
}

/**
 * Verifies ownership/access for a CustomerProject.
 *
 * Security invariants:
 * - Never reveals whether a non-existent projectId exists to an unauthorised caller.
 * - Uses constant-time SHA-256 verification via `verifyGuestProjectToken`.
 * - Returns `401 MISSING_TOKEN` when no token is provided and caller is not an authorised admin.
 * - Returns `403 INVALID_TOKEN` when token is malformed, invalid, or project does not match.
 */
export async function requireProjectAccess(
  projectId: string,
  request: NextRequest,
  options: { allowAdminRoles?: readonly Role[] } = {}
): Promise<ProjectAccessResult> {
  // Optional privileged admin bypass (only when explicitly permitted by the route)
  if (options.allowAdminRoles && options.allowAdminRoles.length > 0) {
    const admin = await getVerifiedAdminSession(request.headers)
    if (admin && options.allowAdminRoles.includes(admin.role)) {
      const project = await getCustomerProjectById(projectId)
      if (!project) {
        throw new InteriorApiError(404, 'NOT_FOUND', 'Project not found.')
      }
      return { project, accessMode: 'ADMIN', admin }
    }
  }

  const presentedToken = extractGuestTokenFromRequest(request)
  if (!presentedToken) {
    throw new InteriorApiError(
      401,
      'MISSING_TOKEN',
      'Project access token is required to access this project.'
    )
  }

  if (!isValidGuestProjectTokenFormat(presentedToken)) {
    throw new InteriorApiError(403, 'INVALID_TOKEN', 'Access denied for this project.')
  }

  const authRecord = await getCustomerProjectAuthRecord(projectId)
  if (!authRecord || !authRecord.guestTokenHash) {
    // Do NOT return 404 to prevent projectId existence enumeration
    throw new InteriorApiError(403, 'INVALID_TOKEN', 'Access denied for this project.')
  }

  const isValid = verifyGuestProjectToken(presentedToken, authRecord.guestTokenHash)
  if (!isValid) {
    throw new InteriorApiError(403, 'INVALID_TOKEN', 'Access denied for this project.')
  }

  const project = await getCustomerProjectById(projectId)
  if (!project) {
    throw new InteriorApiError(403, 'INVALID_TOKEN', 'Access denied for this project.')
  }

  return { project, accessMode: 'GUEST' }
}
