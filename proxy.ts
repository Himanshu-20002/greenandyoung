import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Best-effort per-instance in-memory rate limiter.
 * NOTE: Not distributed across multiple serverless instances; use a shared store
 * (e.g. Redis / Upstash) for multi-instance production enforcement.
 */
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

interface RateLimitRule {
  bucket: string
  limit: number
  windowMs: number
  message: string
  useInteriorEnvelope?: boolean
}

const EXACT_POST_RULES: Record<string, RateLimitRule> = {
  '/api/bookings': {
    bucket: 'POST:/api/bookings',
    limit: 5,
    windowMs: 60_000,
    message: 'Too many booking requests. Please wait a moment.',
  },
  '/api/estimate': {
    bucket: 'POST:/api/estimate',
    limit: 8,
    windowMs: 60_000,
    message: 'Too many estimate requests. Please wait a moment.',
  },
  '/api/upload': {
    bucket: 'POST:/api/upload',
    limit: 20,
    windowMs: 60_000,
    message: 'Too many upload requests. Please wait a moment.',
  },
  '/api/interior/projects': {
    bucket: 'POST:/api/interior/projects',
    limit: 20,
    windowMs: 60_000,
    message: 'Too many project creation requests. Please wait a moment.',
    useInteriorEnvelope: true,
  },
  '/api/interior/estimates': {
    bucket: 'POST:/api/interior/estimates',
    limit: 60,
    windowMs: 60_000,
    message: 'Too many estimate calculation requests. Please wait a moment.',
    useInteriorEnvelope: true,
  },
  '/api/interior/quotations': {
    bucket: 'POST:/api/interior/quotations',
    limit: 5,
    windowMs: 60_000,
    message: 'Too many quotation requests. Please wait a moment.',
    useInteriorEnvelope: true,
  },
}

const INTERIOR_PROJECT_PATCH_RULE: RateLimitRule = {
  bucket: 'PATCH:/api/interior/projects/:id',
  limit: 60,
  windowMs: 60_000,
  message: 'Too many project update requests. Please wait a moment.',
  useInteriorEnvelope: true,
}

function resolveRateLimitRule(method: string, pathname: string): RateLimitRule | null {
  if (method === 'POST' && pathname in EXACT_POST_RULES) {
    return EXACT_POST_RULES[pathname]
  }
  if (method === 'PATCH' && /^\/api\/interior\/projects\/[^/]+$/.test(pathname)) {
    return INTERIOR_PROJECT_PATCH_RULE
  }
  return null
}

function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const record = rateLimitMap.get(key)

  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs })
    return true
  }

  record.count += 1
  return record.count <= limit
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Best-effort per-instance rate limiting for sensitive write/calculation endpoints
  const rule = resolveRateLimitRule(request.method, pathname)
  if (rule) {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      (request as NextRequest & { ip?: string }).ip ||
      '127.0.0.1'

    if (!checkRateLimit(`${rule.bucket}:${ip}`, rule.limit, rule.windowMs)) {
      if (rule.useInteriorEnvelope) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'RATE_LIMITED',
              message: rule.message,
            },
          },
          { status: 429, headers: { 'Cache-Control': 'no-store' } }
        )
      }
      return NextResponse.json({ error: rule.message }, { status: 429 })
    }
  }

  // Fast-fail cookie check for Admin UI routes in production.
  // Authoritative session & RBAC verification is always enforced server-side via lib/admin-auth.ts.
  if (pathname.startsWith('/admin')) {
    const sessionToken =
      request.cookies.get('better-auth.session_token') ||
      request.cookies.get('__Secure-better-auth.session_token') ||
      request.cookies.get('__secure-better-auth.session_token')

    if (!sessionToken && process.env.NODE_ENV === 'production') {
      return NextResponse.redirect(new URL('/auth', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/bookings',
    '/api/estimate',
    '/api/upload',
    '/api/interior/:path*',
  ],
}
