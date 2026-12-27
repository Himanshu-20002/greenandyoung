/**
 * Dependency-free deterministic verification suite for `lib/interior/pricing-engine.ts`.
 * Uses fixed test dates (never wall-clock time) and zero database/network I/O.
 */

import assert from 'node:assert/strict'
import { ObjectId } from 'mongodb'
import {
  calculateProjectEstimate,
  PricingValidationError,
  resolveEffectivePricingVersion,
  roundHalfUpPaise,
  roundHalfUpTo2Decimals,
} from '../lib/interior/pricing-engine'
import type {
  FinishDoc,
  MaterialDoc,
  PricingRuleDoc,
  PricingVersionDoc,
  ProductDoc,
  ProductOptionDoc,
} from '../lib/interior/types'

const FIXED_NOW = new Date('2026-06-15T10:00:00.000Z')
const PAST_DATE = new Date('2026-01-01T00:00:00.000Z')
const EXPIRED_DATE = new Date('2026-05-01T00:00:00.000Z')
const FUTURE_DATE = new Date('2026-09-01T00:00:00.000Z')

const adminId = new ObjectId('67a000000000000000000001')
const roomId = new ObjectId('67a000000000000000000010')
const vActiveId = new ObjectId('67a000000000000000000101')
const vFutureId = new ObjectId('67a000000000000000000102')
const vExpiredId = new ObjectId('67a000000000000000000103')
const vDraftId = new ObjectId('67a000000000000000000104')
const vOverlapId = new ObjectId('67a000000000000000000105')

const matPlywoodId = new ObjectId('67a000000000000000000201')
const matMarbleId = new ObjectId('67a000000000000000000202')
const matInactiveId = new ObjectId('67a000000000000000000203')

const finPuId = new ObjectId('67a000000000000000000301')
const finVeneerId = new ObjectId('67a000000000000000000302')
const finIncompatibleId = new ObjectId('67a000000000000000000303')

const pFixedId = new ObjectId('67a000000000000000000401')
const pSqftId = new ObjectId('67a000000000000000000402')
const pRftId = new ObjectId('67a000000000000000000403')
const pUnitId = new ObjectId('67a000000000000000000404')
const pCustomId = new ObjectId('67a000000000000000000405')
const pUnpricedId = new ObjectId('67a000000000000000000406')

const optValidId = new ObjectId('67a000000000000000000501')
const optInactiveId = new ObjectId('67a000000000000000000502')
const optWrongProductId = new ObjectId('67a000000000000000000503')

function makeVersion(overrides: Partial<PricingVersionDoc>): PricingVersionDoc {
  return {
    _id: vActiveId,
    name: 'v1',
    versionNumber: 1,
    status: 'PUBLISHED',
    effectiveFrom: PAST_DATE,
    effectiveTo: null,
    createdBy: adminId,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
    ...overrides,
  }
}

function makeProduct(overrides: Partial<ProductDoc>): ProductDoc {
  return {
    _id: pFixedId,
    roomCategoryId: roomId,
    name: 'Test Product',
    slug: 'test-product',
    description: 'Test product description',
    pricingMethod: 'FIXED',
    allowedMaterialIds: [matPlywoodId, matMarbleId],
    allowedFinishIds: [finPuId, finVeneerId],
    isFeatured: false,
    isPublished: true,
    sortOrder: 0,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
    ...overrides,
  }
}

const materials: MaterialDoc[] = [
  {
    _id: matPlywoodId,
    name: 'BWP Marine Ply',
    slug: 'bwp-marine-ply',
    category: 'CORE',
    description: 'Marine grade',
    isActive: true,
    sortOrder: 0,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: matMarbleId,
    name: 'Italian Marble',
    slug: 'italian-marble',
    category: 'STONE',
    description: 'Statuario',
    isActive: true,
    sortOrder: 1,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: matInactiveId,
    name: 'Retired Material',
    slug: 'retired-material',
    category: 'CORE',
    description: 'Inactive',
    isActive: false,
    sortOrder: 2,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
]

const finishes: FinishDoc[] = [
  {
    _id: finPuId,
    name: 'Matte PU',
    slug: 'matte-pu',
    description: 'Satin PU',
    compatibleMaterialIds: [matPlywoodId],
    colourPalette: [],
    isActive: true,
    sortOrder: 0,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: finVeneerId,
    name: 'Walnut Veneer',
    slug: 'walnut-veneer',
    description: 'Fluted walnut',
    compatibleMaterialIds: [matPlywoodId, matMarbleId],
    colourPalette: [],
    isActive: true,
    sortOrder: 1,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: finIncompatibleId,
    name: 'Stone Polish Only',
    slug: 'stone-polish',
    description: 'Marble only',
    compatibleMaterialIds: [matMarbleId],
    colourPalette: [],
    isActive: true,
    sortOrder: 2,
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
]

const products: ProductDoc[] = [
  makeProduct({ _id: pFixedId, name: 'Fixed Console', slug: 'fixed-console', pricingMethod: 'FIXED' }),
  makeProduct({
    _id: pSqftId,
    name: 'Wardrobe',
    slug: 'wardrobe',
    pricingMethod: 'PER_SQFT',
    dimensionConstraints: {
      minLengthFt: 3,
      maxLengthFt: 20,
      minHeightFt: 6,
      maxHeightFt: 12,
      minAreaSqft: 18,
      maxAreaSqft: 240,
    },
  }),
  makeProduct({ _id: pRftId, name: 'Island Kitchen', slug: 'island-kitchen', pricingMethod: 'PER_RFT' }),
  makeProduct({ _id: pUnitId, name: 'Dining Chair', slug: 'dining-chair', pricingMethod: 'PER_UNIT' }),
  makeProduct({ _id: pCustomId, name: 'Onyx Mandir', slug: 'onyx-mandir', pricingMethod: 'CUSTOM_QUOTE' }),
  makeProduct({ _id: pUnpricedId, name: 'Unpriced Vanity', slug: 'unpriced-vanity', pricingMethod: 'FIXED' }),
]

const options: ProductOptionDoc[] = [
  {
    _id: optValidId,
    productId: pFixedId,
    name: 'Blum Soft-Close',
    optionType: 'SINGLE',
    isRequired: false,
    isActive: true,
    sortOrder: 0,
    allowedMaterialIds: [matPlywoodId],
    allowedFinishIds: [],
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: optInactiveId,
    productId: pFixedId,
    name: 'Old Option',
    optionType: 'SINGLE',
    isRequired: false,
    isActive: false,
    sortOrder: 1,
    allowedMaterialIds: [],
    allowedFinishIds: [],
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: optWrongProductId,
    productId: pRftId,
    name: 'Kitchen Carousel',
    optionType: 'SINGLE',
    isRequired: false,
    isActive: true,
    sortOrder: 0,
    allowedMaterialIds: [],
    allowedFinishIds: [],
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
]

const rules: PricingRuleDoc[] = [
  {
    _id: new ObjectId(),
    pricingVersionId: vActiveId,
    productId: pFixedId,
    pricingMethod: 'FIXED',
    ratePaise: 5000000, // Rs 50,000
    minChargePaise: null,
    currency: 'INR',
    installationAdjustment: { type: 'FLAT', value: 250000 }, // Rs 2,500
    materialAdjustments: {
      [matPlywoodId.toString()]: { type: 'FLAT', value: 100000 }, // Rs 1,000
      [matMarbleId.toString()]: { type: 'PERCENTAGE', value: 12.5 }, // 12.5%
    },
    finishAdjustments: {
      [finPuId.toString()]: { type: 'PERCENTAGE', value: 5 }, // 5%
      [finVeneerId.toString()]: { type: 'FLAT', value: 300000 }, // Rs 3,000
    },
    status: 'APPROVED',
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: new ObjectId(),
    pricingVersionId: vActiveId,
    productId: pSqftId,
    pricingMethod: 'PER_SQFT',
    ratePaise: 185055, // Rs 1,850.55 / sqft (tests fractional precision)
    minChargePaise: 5000000, // Rs 50,000 floor
    currency: 'INR',
    installationAdjustment: { type: 'PERCENTAGE', value: 10 },
    materialAdjustments: {
      [matPlywoodId.toString()]: { type: 'PER_UNIT', value: 20000 }, // Rs 200 / sqft
    },
    finishAdjustments: {
      [finPuId.toString()]: { type: 'PER_UNIT', value: 15000 }, // Rs 150 / sqft
    },
    status: 'APPROVED',
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: new ObjectId(),
    pricingVersionId: vActiveId,
    productId: pRftId,
    pricingMethod: 'PER_RFT',
    ratePaise: 2200000, // Rs 22,000 / rft
    minChargePaise: null,
    currency: 'INR',
    status: 'APPROVED',
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
  {
    _id: new ObjectId(),
    pricingVersionId: vActiveId,
    productId: pUnitId,
    pricingMethod: 'PER_UNIT',
    ratePaise: 1250000, // Rs 12,500 / unit
    minChargePaise: null,
    currency: 'INR',
    status: 'APPROVED',
    deletedAt: null,
    createdAt: PAST_DATE,
    updatedAt: PAST_DATE,
  },
]

const activeVersion = makeVersion({})
const versions = [
  activeVersion,
  makeVersion({ _id: vFutureId, versionNumber: 2, effectiveFrom: FUTURE_DATE }),
  makeVersion({ _id: vExpiredId, versionNumber: 3, effectiveFrom: PAST_DATE, effectiveTo: EXPIRED_DATE }),
  makeVersion({ _id: vDraftId, versionNumber: 4, status: 'DRAFT' }),
]

let passed = 0
function test(name: string, fn: () => void) {
  fn()
  passed += 1
}

// --- A. Version Resolution ---
test('Selects effective PUBLISHED version and ignores future/expired/draft', () => {
  const res = resolveEffectivePricingVersion(versions, FIXED_NOW)
  assert.equal(res.status, 'RESOLVED')
  assert.equal(res.version?._id.toString(), vActiveId.toString())
})

test('Returns NO_ACTIVE_VERSION when none eligible', () => {
  const res = resolveEffectivePricingVersion(
    [makeVersion({ _id: vFutureId, effectiveFrom: FUTURE_DATE }), makeVersion({ _id: vDraftId, status: 'DRAFT' })],
    FIXED_NOW
  )
  assert.equal(res.status, 'NO_ACTIVE_VERSION')
  assert.equal(res.version, null)
})

test('Detects overlapping PUBLISHED versions as AMBIGUOUS_OVERLAP', () => {
  const res = resolveEffectivePricingVersion(
    [activeVersion, makeVersion({ _id: vOverlapId, versionNumber: 5, effectiveFrom: PAST_DATE })],
    FIXED_NOW
  )
  assert.equal(res.status, 'AMBIGUOUS_OVERLAP')
  assert.equal(res.version, null)
  assert.equal(res.overlappingVersionIds.length, 2)
})

// --- B. All 5 Pricing Methods ---
test('FIXED default quantity = 1 + FLAT installation', () => {
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pFixedId.toString() }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.status, 'COMPLETE')
  assert.equal(est.lineItems[0].effectiveQuantity, 1)
  assert.equal(est.lineItems[0].componentCostPaise, 5000000)
  assert.equal(est.installationTotalPaise, 250000)
  assert.equal(est.estimatedTotalPaise, 5250000)
})

test('FIXED quantity > 1 + FLAT material + PERCENTAGE finish + valid option', () => {
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [
      {
        productId: pFixedId.toString(),
        quantity: 2,
        materialId: matPlywoodId.toString(),
        finishId: finPuId.toString(),
        selectedOptionIds: [optValidId.toString()],
      },
    ],
    calculatedAt: FIXED_NOW,
  })
  // Base = 2 * 5,000,000 = 10,000,000; mat FLAT = +100,000; fin 5% = +500,000 => component = 10,600,000
  assert.equal(est.lineItems[0].componentCostPaise, 10600000)
  assert.equal(est.lineItems[0].installationChargePaise, 250000)
  assert.equal(est.estimatedTotalPaise, 10850000)
})

test('PER_SQFT explicit area + minCharge floor + PER_UNIT material/finish + PERCENTAGE installation', () => {
  // 20 sqft * 185,055 = 3,701,100 < minCharge 5,000,000 => effectiveBase = 5,000,000
  // mat PER_UNIT: 20 * 20,000 = 400,000; fin PER_UNIT: 20 * 15,000 = 300,000
  // component = 5,700,000; install 10% = 570,000; total = 6,270,000
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [
      {
        productId: pSqftId.toString(),
        dimensions: { areaSqft: 20 },
        materialId: matPlywoodId.toString(),
        finishId: finPuId.toString(),
      },
    ],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.lineItems[0].minChargeAppliedPaise, 5000000)
  assert.equal(est.lineItems[0].componentCostPaise, 5700000)
  assert.equal(est.lineItems[0].installationChargePaise, 570000)
  assert.equal(est.estimatedTotalPaise, 6270000)
})

test('PER_SQFT using lengthFt x heightFt (above minCharge) with fractional precision', () => {
  // 10.33 * 8.5 = 87.805 -> roundHalfUpTo2Decimals = 87.81
  // 87.81 * 185055 = 16,249,679.55 -> roundHalfUpPaise = 16,249,680
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pSqftId.toString(), dimensions: { lengthFt: 10.33, heightFt: 8.5 } }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.lineItems[0].effectiveQuantity, 87.81)
  assert.equal(est.lineItems[0].baseSubtotalPaise, 16249680)
  assert.equal(est.lineItems[0].minChargeAppliedPaise, null)
})

test('PER_SQFT using lengthFt x widthFt', () => {
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pSqftId.toString(), dimensions: { lengthFt: 10, widthFt: 6 } }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.lineItems[0].effectiveQuantity, 60)
})

test('PER_RFT explicit runningFt and lengthFt fallback', () => {
  const est1 = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pRftId.toString(), dimensions: { runningFt: 14.5 } }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est1.lineItems[0].effectiveQuantity, 14.5)
  assert.equal(est1.lineItems[0].componentCostPaise, 31900000)

  const est2 = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pRftId.toString(), dimensions: { lengthFt: 10 } }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est2.lineItems[0].effectiveQuantity, 10)
  assert.equal(est2.lineItems[0].componentCostPaise, 22000000)
})

test('PER_UNIT integer quantity', () => {
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pUnitId.toString(), quantity: 6 }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.lineItems[0].componentCostPaise, 7500000)
})

test('CUSTOM_QUOTE & unpriced product return QUOTATION_REQUIRED with null componentCost', () => {
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pCustomId.toString() }, { productId: pUnpricedId.toString() }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.status, 'QUOTATION_REQUIRED')
  assert.equal(est.hasCustomQuoteItems, true)
  assert.equal(est.estimatedTotalPaise, null)
  assert.equal(est.lineItems[0].componentCostPaise, null)
  assert.equal(est.lineItems[1].componentCostPaise, null)
})

test('Mixed priced + custom quote yields PARTIAL status (never COMPLETE)', () => {
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: [{ productId: pFixedId.toString() }, { productId: pCustomId.toString() }],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.status, 'PARTIAL')
  assert.equal(est.isPartial, true)
  assert.equal(est.hasCustomQuoteItems, true)
  assert.equal(est.estimatedTotalPaise, 5250000)
})

test('Zero/negative/draft pricing rules degrade safely to QUOTATION_REQUIRED', () => {
  const badRules: PricingRuleDoc[] = [
    { ...rules[0], ratePaise: 0 },
    { ...rules[2], status: 'DRAFT' },
  ]
  const est = calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: badRules,
    products,
    materials,
    finishes,
    options,
    selections: [
      { productId: pFixedId.toString() },
      { productId: pRftId.toString(), dimensions: { runningFt: 10 } },
    ],
    calculatedAt: FIXED_NOW,
  })
  assert.equal(est.status, 'QUOTATION_REQUIRED')
  assert.equal(est.estimatedTotalPaise, null)
})

// --- C. Validation & Security Rejections ---
test('Rejects out-of-range dimensions, NaN, Infinity, fractional quantity, and price tampering', () => {
  const runSel = (selection: Record<string, unknown>) =>
    calculateProjectEstimate({
      pricingVersions: versions,
      pricingRules: rules,
      products,
      materials,
      finishes,
      options,
      selections: [selection as never],
      calculatedAt: FIXED_NOW,
    })

  assert.throws(() => runSel({ productId: pSqftId.toString(), dimensions: { lengthFt: 2, heightFt: 8 } }), PricingValidationError)
  assert.throws(() => runSel({ productId: pSqftId.toString(), dimensions: { lengthFt: 25, heightFt: 8 } }), PricingValidationError)
  assert.throws(() => runSel({ productId: pSqftId.toString(), dimensions: { areaSqft: Number.NaN } }), PricingValidationError)
  assert.throws(() => runSel({ productId: pSqftId.toString(), dimensions: { areaSqft: Number.POSITIVE_INFINITY } }), PricingValidationError)
  assert.throws(() => runSel({ productId: pUnitId.toString(), quantity: 2.5 }), PricingValidationError)
  assert.throws(() => runSel({ productId: pFixedId.toString(), price: 100 }), PricingValidationError)
  assert.throws(() => runSel({ productId: pFixedId.toString(), ratePaise: 100, total: 100 }), PricingValidationError)
})

test('Rejects inactive/wrong-product options and incompatible material+finish pairs', () => {
  const runSel = (selection: Record<string, unknown>) =>
    calculateProjectEstimate({
      pricingVersions: versions,
      pricingRules: rules,
      products,
      materials,
      finishes,
      options,
      selections: [selection as never],
      calculatedAt: FIXED_NOW,
    })

  assert.throws(() => runSel({ productId: pFixedId.toString(), selectedOptionIds: [optInactiveId.toString()] }), PricingValidationError)
  assert.throws(() => runSel({ productId: pFixedId.toString(), selectedOptionIds: [optWrongProductId.toString()] }), PricingValidationError)
  assert.throws(() => runSel({ productId: pFixedId.toString(), materialId: matMarbleId.toString(), finishId: finPuId.toString() }), PricingValidationError)
})

// --- D. Rounding Half-Up Boundaries ---
test('Round-half-up boundary verification', () => {
  assert.equal(roundHalfUpPaise(100.49), 100)
  assert.equal(roundHalfUpPaise(100.5), 101)
  assert.equal(roundHalfUpTo2Decimals(12.345), 12.35)
  assert.equal(roundHalfUpTo2Decimals(12.344), 12.34)
})

console.log(`ALL_PRICING_ENGINE_TESTS_PASSED (${passed}/${passed})`)
