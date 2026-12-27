/**
 * Dependency-free Milestone 4 API contract & security helper verification script.
 * Zero database I/O — safe to run in any environment without touching production MongoDB.
 */
import assert from 'node:assert/strict'
import { ObjectId } from 'mongodb'
import { z } from 'zod'
import { AdminAuthError } from '../lib/admin-auth'
import { InteriorDataError } from '../lib/interior/collections'
import { PricingValidationError } from '../lib/interior/pricing-engine'
import {
  apiError,
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  NO_STORE_HEADERS,
  parsePagination,
} from '../lib/interior/api/responses'
import {
  buildPublicProductPricingSummary,
} from '../lib/interior/api/estimate-service'
import {
  generateGuestProjectToken,
  hashGuestProjectToken,
  verifyGuestProjectToken,
} from '../lib/interior/security/guest-project-token'
import type { PricingRuleDoc, PricingVersionDoc, ProductDoc } from '../lib/interior/types'

async function run() {
  let passed = 0

  // 1. Standard success envelope & no-store headers
  {
    const res = apiSuccess({ hello: 'world' }, { status: 201, meta: { total: 1 }, noStore: true })
    assert.equal(res.status, 201)
    assert.equal(res.headers.get('cache-control'), NO_STORE_HEADERS['Cache-Control'])
    const json = await res.json()
    assert.deepEqual(json, { success: true, data: { hello: 'world' }, meta: { total: 1 } })
    passed++
  }

  // 2. Standard error envelope
  {
    const res = apiError(409, 'PROJECT_LOCKED', 'Locked', { noStore: true })
    assert.equal(res.status, 409)
    assert.equal(res.headers.get('cache-control'), NO_STORE_HEADERS['Cache-Control'])
    const json = await res.json()
    assert.deepEqual(json, {
      success: false,
      error: { code: 'PROJECT_LOCKED', message: 'Locked' },
    })
    passed++
  }

  // 3. Pagination clamping & defaults
  {
    const p1 = parsePagination(new URLSearchParams('page=2&limit=999'), { limit: 20, maxLimit: 40 })
    assert.deepEqual(p1, { page: 2, limit: 40, skip: 40 })

    const p2 = parsePagination(new URLSearchParams('page=-5&limit=0'), { limit: 20, maxLimit: 40 })
    assert.deepEqual(p2, { page: 1, limit: 20, skip: 0 })
    passed++
  }

  // 4. Error mapper: AdminAuthError 401 & 403
  {
    const r401 = handleInteriorApiError(new AdminAuthError(401, 'UNAUTHORIZED', 'Auth required'))
    assert.equal(r401.status, 401)
    const j401 = await r401.json()
    assert.equal(j401.success, false)
    assert.equal(j401.error.code, 'UNAUTHORIZED')

    const r403 = handleInteriorApiError(new AdminAuthError(403, 'FORBIDDEN', 'Forbidden'))
    assert.equal(r403.status, 403)
    const j403 = await r403.json()
    assert.equal(j403.error.code, 'FORBIDDEN')
    passed++
  }

  // 5. Error mapper: ZodError returns 400 VALIDATION_ERROR without stack trace
  {
    const schema = z.object({ carpetAreaSqft: z.number().positive() }).strict()
    const parsed = schema.safeParse({ carpetAreaSqft: -10, pricePaise: 100 })
    assert.equal(parsed.success, false)
    const res = handleInteriorApiError(parsed.error)
    assert.equal(res.status, 400)
    const json = await res.json()
    assert.equal(json.success, false)
    assert.equal(json.error.code, 'VALIDATION_ERROR')
    assert.ok(Array.isArray(json.error.details?.issues))
    passed++
  }

  // 6. Error mapper: PricingValidationError & InteriorDataError & InteriorApiError
  {
    const rPricing = handleInteriorApiError(
      new PricingValidationError('INVALID_DIMENSIONS', 'Bad dims')
    )
    assert.equal(rPricing.status, 400)

    const rNotFound = handleInteriorApiError(
      new PricingValidationError('PRODUCT_NOT_FOUND', 'Missing')
    )
    assert.equal(rNotFound.status, 404)

    const rDup = handleInteriorApiError(new InteriorDataError('DUPLICATE_KEY', 'Dup'))
    assert.equal(rDup.status, 409)

    const rApi = handleInteriorApiError(new InteriorApiError(403, 'INVALID_TOKEN', 'Denied'))
    assert.equal(rApi.status, 403)
    passed++
  }

  // 7. Error mapper: unknown error never leaks internal details
  {
    const origError = console.error
    console.error = () => {}
    try {
      const res = handleInteriorApiError(new Error('mongodb://secret-connection-string'))
      assert.equal(res.status, 500)
      const json = await res.json()
      assert.equal(json.error.code, 'INTERNAL_ERROR')
      assert.ok(!JSON.stringify(json).includes('secret-connection-string'))
    } finally {
      console.error = origError
    }
    passed++
  }

  // 8. Public pricing summary: returns PRICED for approved rule and QUOTATION_REQUIRED when missing
  {
    const versionId = new ObjectId()
    const productId = new ObjectId()
    const now = new Date()
    const activeVersion: PricingVersionDoc = {
      _id: versionId,
      name: 'Rate Card v1',
      versionNumber: 1,
      status: 'PUBLISHED',
      effectiveFrom: new Date(now.getTime() - 10_000),
      effectiveTo: null,
      createdBy: new ObjectId(),
      approvedBy: new ObjectId(),
      publishedBy: new ObjectId(),
      notes: null,
      createdAt: now,
      updatedAt: now,
    }
    const product: Pick<ProductDoc, '_id' | 'pricingMethod'> = {
      _id: productId,
      pricingMethod: 'PER_SQFT',
    }
    const approvedRule: PricingRuleDoc = {
      _id: new ObjectId(),
      pricingVersionId: versionId,
      productId,
      pricingMethod: 'PER_SQFT',
      ratePaise: 185_000,
      minChargePaise: 500_000,
      currency: 'INR',
      unitLabel: 'SQFT',
      installationAdjustment: null,
      materialAdjustments: null,
      finishAdjustments: null,
      status: 'APPROVED',
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    }

    const priced = buildPublicProductPricingSummary(product, activeVersion, [approvedRule])
    assert.equal(priced.status, 'PRICED')
    assert.equal(priced.ratePaise, 185_000)
    assert.equal(priced.pricingVersionNumber, 1)

    const missing = buildPublicProductPricingSummary(product, activeVersion, [])
    assert.equal(missing.status, 'QUOTATION_REQUIRED')
    assert.equal(missing.ratePaise, null)

    const customQuote = buildPublicProductPricingSummary(
      { _id: new ObjectId(), pricingMethod: 'CUSTOM_QUOTE' },
      activeVersion,
      [approvedRule]
    )
    assert.equal(customQuote.status, 'QUOTATION_REQUIRED')
    assert.equal(customQuote.ratePaise, null)
    passed++
  }

  // 9. Guest token isolation: token A never validates against project B hash
  {
    const tokenA = generateGuestProjectToken()
    const tokenB = generateGuestProjectToken()
    const hashA = hashGuestProjectToken(tokenA)
    const hashB = hashGuestProjectToken(tokenB)
    assert.equal(verifyGuestProjectToken(tokenA, hashA), true)
    assert.equal(verifyGuestProjectToken(tokenA, hashB), false)
    assert.equal(verifyGuestProjectToken(tokenB, hashA), false)
    assert.equal(verifyGuestProjectToken('', hashA), false)
    assert.equal(verifyGuestProjectToken('malformed-token', hashA), false)
    passed++
  }

  console.log(`Milestone 4 API contract verification: ${passed}/9 groups PASSED`)
  process.exit(0)
}

run().catch((err) => {
  console.error('Verification failed:', err)
  process.exit(1)
})
