import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { AdminAuthError } from '@/lib/admin-auth'
import { InteriorDataError } from '@/lib/interior/collections'
import { PricingValidationError } from '@/lib/interior/pricing-engine'

export const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
} as const

export const PUBLIC_CATALOGUE_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
} as const

export interface ApiSuccessEnvelope<T> {
  success: true
  data: T
  meta?: Record<string, unknown>
}

export interface ApiErrorEnvelope {
  success: false
  error: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
}

export class InteriorApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, unknown>

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'InteriorApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function apiSuccess<T>(
  data: T,
  options: {
    status?: number
    meta?: Record<string, unknown>
    noStore?: boolean
    headers?: Record<string, string>
  } = {}
): NextResponse<ApiSuccessEnvelope<T>> {
  const body: ApiSuccessEnvelope<T> =
    options.meta !== undefined ? { success: true, data, meta: options.meta } : { success: true, data }

  const mergedHeaders: Record<string, string> = {
    ...(options.noStore ? NO_STORE_HEADERS : {}),
    ...(options.headers ?? {}),
  }

  return NextResponse.json(body, {
    status: options.status ?? 200,
    headers: Object.keys(mergedHeaders).length > 0 ? mergedHeaders : undefined,
  })
}

export function apiError(
  status: number,
  code: string,
  message: string,
  options: {
    details?: Record<string, unknown>
    noStore?: boolean
  } = {}
): NextResponse<ApiErrorEnvelope> {
  const body: ApiErrorEnvelope = {
    success: false,
    error: {
      code,
      message,
      ...(options.details ? { details: options.details } : {}),
    },
  }

  return NextResponse.json(body, {
    status,
    headers: options.noStore ? NO_STORE_HEADERS : undefined,
  })
}

/**
 * Safely parses a JSON request body. Throws a typed 400 InteriorApiError on invalid JSON.
 */
export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new InteriorApiError(400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }
}

/**
 * Safely parses bounded pagination query parameters.
 */
export function parsePagination(
  searchParams: URLSearchParams,
  defaults: { limit?: number; maxLimit?: number } = {}
): { page: number; limit: number; skip: number } {
  const defaultLimit = defaults.limit ?? 20
  const maxLimit = defaults.maxLimit ?? 40

  const rawPage = Number(searchParams.get('page') ?? '1')
  const rawLimit = Number(searchParams.get('limit') ?? String(defaultLimit))

  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 10_000 ? rawPage : 1
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  }
}

/**
 * Central error mapper for all Smart Interior Studio Route Handlers.
 * Never leaks stack traces, database internals, or secret values.
 */
export function handleInteriorApiError(
  error: unknown,
  options: { noStore?: boolean } = {}
): NextResponse<ApiErrorEnvelope> {
  const noStore = options.noStore ?? true

  if (error instanceof InteriorApiError) {
    return apiError(error.status, error.code, error.message, {
      details: error.details,
      noStore,
    })
  }

  if (error instanceof AdminAuthError) {
    return apiError(error.status, error.code, error.message, { noStore })
  }

  if (error instanceof ZodError) {
    const fieldErrors = error.issues.slice(0, 12).map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }))
    return apiError(400, 'VALIDATION_ERROR', 'Invalid request payload.', {
      details: { issues: fieldErrors },
      noStore,
    })
  }

  if (error instanceof PricingValidationError) {
    const status = error.code === 'PRODUCT_NOT_FOUND' ? 404 : 400
    return apiError(status, error.code, error.message, { noStore })
  }

  if (error instanceof InteriorDataError) {
    switch (error.code) {
      case 'INVALID_ID':
        return apiError(400, 'INVALID_ID', error.message, { noStore })
      case 'NOT_FOUND':
        return apiError(404, 'NOT_FOUND', error.message, { noStore })
      case 'DUPLICATE_KEY':
        return apiError(409, 'CONFLICT', error.message, { noStore })
      case 'VALIDATION_ERROR':
        return apiError(400, 'VALIDATION_ERROR', error.message, { noStore })
    }
  }

  console.error('[interior-api] Unexpected server error:', error)
  return apiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred. Please try again.', {
    noStore,
  })
}
