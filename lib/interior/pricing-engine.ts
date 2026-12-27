import { z } from 'zod'
import { MONEY_CURRENCY, type PricingMethod } from './constants'
import {
  mongoObjectIdSchema,
  positiveQuantitySchema,
  roomDimensionsSchema,
} from './schemas'
import type {
  FinishDoc,
  MaterialDoc,
  PricingAdjustmentMeta,
  PricingRuleDoc,
  PricingVersionDoc,
  ProductDoc,
  ProductOptionDoc,
  RoomDimensions,
} from './types'

// ---------------------------------------------------------------------------
// Public Calculation Types & Output Contract
// ---------------------------------------------------------------------------

export type LineEstimateStatus = 'PRICED' | 'QUOTATION_REQUIRED'
export type ProjectEstimateStatus = 'COMPLETE' | 'PARTIAL' | 'QUOTATION_REQUIRED'

export type VersionResolutionStatus =
  | 'RESOLVED'
  | 'NO_ACTIVE_VERSION'
  | 'AMBIGUOUS_OVERLAP'

export interface VersionResolutionResult {
  status: VersionResolutionStatus
  version: PricingVersionDoc | null
  overlappingVersionIds: string[]
}

export interface EstimateSelectionInput {
  selectionId?: string
  productId: string
  materialId?: string | null
  finishId?: string | null
  selectedOptionIds?: string[]
  dimensions?: RoomDimensions | null
  quantity?: number
}

export interface CalculateProjectEstimateInput {
  pricingVersions: readonly PricingVersionDoc[]
  pricingRules: readonly PricingRuleDoc[]
  products: readonly ProductDoc[]
  materials: readonly MaterialDoc[]
  finishes: readonly FinishDoc[]
  options: readonly ProductOptionDoc[]
  selections: readonly EstimateSelectionInput[]
  calculatedAt: Date
}

export interface LineItemEstimateResult {
  selectionId: string | null
  productId: string
  productName: string
  pricingVersionId: string | null
  pricingVersionNumber: number | null
  pricingMethod: PricingMethod
  status: LineEstimateStatus
  effectiveQuantity: number | null
  unitLabel: string | null
  ratePaise: number | null
  baseSubtotalPaise: number | null
  minChargeAppliedPaise: number | null
  effectiveBasePaise: number | null
  materialAdjustmentPaise: number
  finishAdjustmentPaise: number
  optionsAdjustmentPaise: number
  additionalChargesPaise: number
  installationChargePaise: number
  discountPaise: number
  componentCostPaise: number | null
  notes: string[]
}

export interface ProjectEstimateResult {
  currency: typeof MONEY_CURRENCY
  pricingVersionId: string | null
  pricingVersionNumber: number | null
  calculatedAt: string
  status: ProjectEstimateStatus
  isPartial: boolean
  hasCustomQuoteItems: boolean
  lineItems: LineItemEstimateResult[]
  subtotalPaise: number
  installationTotalPaise: number
  additionalChargesTotalPaise: number
  discountTotalPaise: number
  /** Null when status === 'QUOTATION_REQUIRED' (no priced items); partial total when status === 'PARTIAL' */
  estimatedTotalPaise: number | null
  /** Explicit disclosure that GST/tax is not yet configured in the active schema */
  taxPolicyStatus: 'NOT_CONFIGURED'
  disclaimer: string
}

export class PricingValidationError extends Error {
  readonly code:
    | 'INVALID_SELECTION_INPUT'
    | 'INVALID_DIMENSIONS'
    | 'INVALID_QUANTITY'
    | 'INVALID_MATERIAL'
    | 'INVALID_FINISH'
    | 'INVALID_OPTION'
    | 'PRODUCT_NOT_FOUND'

  constructor(code: PricingValidationError['code'], message: string) {
    super(message)
    this.name = 'PricingValidationError'
    this.code = code
  }
}

// Strict boundary schema: rejects unexpected fields (e.g. client-supplied price/rate/ratePaise/subtotal/total)
const estimateSelectionInputSchema = z
  .object({
    selectionId: z.string().trim().min(1).max(64).optional(),
    productId: mongoObjectIdSchema,
    materialId: mongoObjectIdSchema.optional().nullable(),
    finishId: mongoObjectIdSchema.optional().nullable(),
    selectedOptionIds: z.array(mongoObjectIdSchema).max(20).optional().default([]),
    dimensions: roomDimensionsSchema.optional().nullable(),
    quantity: z.number().optional(),
  })
  .strict()

// ---------------------------------------------------------------------------
// Deterministic Rounding & Integer-Paise Helpers
// Policy: Round-Half-Up (ties >= 0.5 round up) for all non-negative quantities & paise
// ---------------------------------------------------------------------------

export function roundHalfUpTo2Decimals(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new PricingValidationError('INVALID_DIMENSIONS', 'Measurement must be a finite non-negative number.')
  }
  return Math.floor(value * 100 + 0.5 + 1e-12) / 100
}

export function roundHalfUpPaise(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new PricingValidationError('INVALID_SELECTION_INPUT', 'Computed monetary amount is not finite.')
  }
  return Math.floor(value + 0.5 + 1e-12)
}

function multiplyQuantityByPaiseRate(effectiveQuantity: number, ratePaise: number): number {
  const scaledQty = Math.round(effectiveQuantity * 100)
  return roundHalfUpPaise((scaledQty * ratePaise) / 100)
}

function idToString(id: { toString(): string } | string): string {
  return typeof id === 'string' ? id : id.toString()
}

// ---------------------------------------------------------------------------
// 1. Effective Published Pricing Version Resolution
// ---------------------------------------------------------------------------

export function resolveEffectivePricingVersion(
  versions: readonly PricingVersionDoc[],
  now: Date
): VersionResolutionResult {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new PricingValidationError('INVALID_SELECTION_INPUT', 'A valid calculation timestamp is required.')
  }

  const nowMs = now.getTime()
  const eligible = versions.filter((v) => {
    if (v.status !== 'PUBLISHED') return false
    const fromMs = v.effectiveFrom.getTime()
    if (Number.isNaN(fromMs) || fromMs > nowMs) return false
    if (v.effectiveTo !== undefined && v.effectiveTo !== null) {
      const toMs = v.effectiveTo.getTime()
      if (Number.isNaN(toMs) || toMs < nowMs) return false
    }
    return true
  })

  if (eligible.length === 0) {
    return { status: 'NO_ACTIVE_VERSION', version: null, overlappingVersionIds: [] }
  }

  if (eligible.length > 1) {
    return {
      status: 'AMBIGUOUS_OVERLAP',
      version: null,
      overlappingVersionIds: eligible.map((v) => idToString(v._id)),
    }
  }

  return { status: 'RESOLVED', version: eligible[0], overlappingVersionIds: [] }
}

// ---------------------------------------------------------------------------
// 2. Approved Pricing Rule Resolution
// ---------------------------------------------------------------------------

export function resolveApprovedPricingRule(
  rules: readonly PricingRuleDoc[],
  pricingVersionId: string,
  product: ProductDoc
): PricingRuleDoc | null {
  const productId = idToString(product._id)
  const matching = rules.filter(
    (r) =>
      r.deletedAt == null &&
      r.status === 'APPROVED' &&
      idToString(r.pricingVersionId) === pricingVersionId &&
      idToString(r.productId) === productId
  )

  if (matching.length !== 1) return null
  const rule = matching[0]

  // Method must match product contract
  if (rule.pricingMethod !== product.pricingMethod) return null
  if (rule.pricingMethod === 'CUSTOM_QUOTE') return null

  if (
    rule.ratePaise === null ||
    typeof rule.ratePaise !== 'number' ||
    !Number.isInteger(rule.ratePaise) ||
    rule.ratePaise <= 0
  ) {
    return null
  }

  if (
    rule.minChargePaise !== undefined &&
    rule.minChargePaise !== null &&
    (!Number.isInteger(rule.minChargePaise) || rule.minChargePaise < 0)
  ) {
    return null
  }

  return rule
}

// ---------------------------------------------------------------------------
// 3. Dimension & Effective Quantity Validation
// ---------------------------------------------------------------------------

export function validateSelectionDimensions(
  product: ProductDoc,
  dimensions: RoomDimensions | null | undefined
): void {
  if (!dimensions) return

  const parsed = roomDimensionsSchema.safeParse(dimensions)
  if (!parsed.success) {
    throw new PricingValidationError('INVALID_DIMENSIONS', 'Invalid or out-of-range dimensions supplied.')
  }

  const d = parsed.data
  const c = product.dimensionConstraints

  // Reject inconsistent explicit areaSqft when lengthFt + (heightFt or widthFt) are also supplied (>1% discrepancy)
  const secondAxis = d.heightFt ?? d.widthFt
  if (d.areaSqft != null && d.lengthFt != null && secondAxis != null) {
    const computedArea = d.lengthFt * secondAxis
    const tolerance = Math.max(0.05, computedArea * 0.01)
    if (Math.abs(d.areaSqft - computedArea) > tolerance) {
      throw new PricingValidationError(
        'INVALID_DIMENSIONS',
        'Supplied areaSqft is inconsistent with supplied linear dimensions.'
      )
    }
  }

  if (!c) return

  if (d.lengthFt != null) {
    if (c.minLengthFt != null && d.lengthFt < c.minLengthFt) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Length is below product minimum constraint.')
    }
    if (c.maxLengthFt != null && d.lengthFt > c.maxLengthFt) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Length exceeds product maximum constraint.')
    }
  }
  if (d.widthFt != null) {
    if (c.minWidthFt != null && d.widthFt < c.minWidthFt) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Width is below product minimum constraint.')
    }
    if (c.maxWidthFt != null && d.widthFt > c.maxWidthFt) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Width exceeds product maximum constraint.')
    }
  }
  if (d.heightFt != null) {
    if (c.minHeightFt != null && d.heightFt < c.minHeightFt) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Height is below product minimum constraint.')
    }
    if (c.maxHeightFt != null && d.heightFt > c.maxHeightFt) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Height exceeds product maximum constraint.')
    }
  }

  const effectiveArea =
    d.areaSqft ?? (d.lengthFt != null && secondAxis != null ? d.lengthFt * secondAxis : null)
  if (effectiveArea != null) {
    if (c.minAreaSqft != null && effectiveArea < c.minAreaSqft) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Area is below product minimum constraint.')
    }
    if (c.maxAreaSqft != null && effectiveArea > c.maxAreaSqft) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'Area exceeds product maximum constraint.')
    }
  }
}

export function calculateEffectiveQuantity(
  pricingMethod: PricingMethod,
  dimensions: RoomDimensions | null | undefined,
  quantity: number | undefined
): { effectiveQuantity: number; defaultUnitLabel: string } | null {
  if (pricingMethod === 'CUSTOM_QUOTE') {
    return null
  }

  if (pricingMethod === 'FIXED' || pricingMethod === 'PER_UNIT') {
    const resolvedQty = quantity === undefined ? 1 : quantity
    const parsedQty = positiveQuantitySchema.safeParse(resolvedQty)
    if (!parsedQty.success) {
      throw new PricingValidationError(
        'INVALID_QUANTITY',
        `Pricing method ${pricingMethod} requires an integer quantity between 1 and 1000.`
      )
    }
    return {
      effectiveQuantity: parsedQty.data,
      defaultUnitLabel: pricingMethod === 'FIXED' ? 'FIXED' : 'UNIT',
    }
  }

  if (pricingMethod === 'PER_SQFT') {
    if (!dimensions) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'PER_SQFT pricing requires areaSqft or lengthFt × heightFt/widthFt.')
    }
    let rawArea: number | null = null
    if (dimensions.areaSqft != null) {
      rawArea = dimensions.areaSqft
    } else if (dimensions.lengthFt != null && dimensions.heightFt != null) {
      rawArea = dimensions.lengthFt * dimensions.heightFt
    } else if (dimensions.lengthFt != null && dimensions.widthFt != null) {
      rawArea = dimensions.lengthFt * dimensions.widthFt
    }

    if (rawArea === null || !Number.isFinite(rawArea) || rawArea <= 0) {
      throw new PricingValidationError('INVALID_DIMENSIONS', 'PER_SQFT pricing requires valid positive area measurements.')
    }

    return {
      effectiveQuantity: roundHalfUpTo2Decimals(rawArea),
      defaultUnitLabel: 'SQFT',
    }
  }

  // PER_RFT
  if (!dimensions) {
    throw new PricingValidationError('INVALID_DIMENSIONS', 'PER_RFT pricing requires runningFt or lengthFt.')
  }
  const rawRft = dimensions.runningFt ?? dimensions.lengthFt ?? null
  if (rawRft === null || !Number.isFinite(rawRft) || rawRft <= 0) {
    throw new PricingValidationError('INVALID_DIMENSIONS', 'PER_RFT pricing requires a positive runningFt or lengthFt.')
  }

  return {
    effectiveQuantity: roundHalfUpTo2Decimals(rawRft),
    defaultUnitLabel: 'RFT',
  }
}

// ---------------------------------------------------------------------------
// 4. Adjustment Calculation (FLAT / PER_UNIT / PERCENTAGE)
// ---------------------------------------------------------------------------

export function computeAdjustmentPaise(
  adjustment: PricingAdjustmentMeta | null | undefined,
  percentageBasePaise: number,
  effectiveQuantity: number
): number {
  if (!adjustment) return 0
  if (!Number.isFinite(adjustment.value) || adjustment.value < 0) {
    throw new PricingValidationError('INVALID_SELECTION_INPUT', 'Invalid pricing adjustment value.')
  }

  if (adjustment.type === 'FLAT') {
    if (!Number.isInteger(adjustment.value)) {
      throw new PricingValidationError('INVALID_SELECTION_INPUT', 'FLAT adjustment must be integer paise.')
    }
    return adjustment.value
  }

  if (adjustment.type === 'PER_UNIT') {
    if (!Number.isInteger(adjustment.value)) {
      throw new PricingValidationError('INVALID_SELECTION_INPUT', 'PER_UNIT adjustment must be integer paise.')
    }
    return multiplyQuantityByPaiseRate(effectiveQuantity, adjustment.value)
  }

  // PERCENTAGE (bounded 0..500%)
  if (adjustment.value > 500) {
    throw new PricingValidationError('INVALID_SELECTION_INPUT', 'Percentage adjustment exceeds maximum bound (500%).')
  }
  return roundHalfUpPaise((percentageBasePaise * adjustment.value) / 100)
}

// ---------------------------------------------------------------------------
// 5. Line-Item Calculation
// ---------------------------------------------------------------------------

export function calculateLineItemEstimate(params: {
  selection: EstimateSelectionInput
  productMap: ReadonlyMap<string, ProductDoc>
  materialMap: ReadonlyMap<string, MaterialDoc>
  finishMap: ReadonlyMap<string, FinishDoc>
  optionMap: ReadonlyMap<string, ProductOptionDoc>
  pricingVersion: PricingVersionDoc | null
  pricingRules: readonly PricingRuleDoc[]
}): LineItemEstimateResult {
  const parsedSel = estimateSelectionInputSchema.safeParse(params.selection)
  if (!parsedSel.success) {
    throw new PricingValidationError(
      'INVALID_SELECTION_INPUT',
      'Invalid selection input or disallowed fields supplied.'
    )
  }
  const sel = parsedSel.data

  const product = params.productMap.get(sel.productId)
  if (!product || product.deletedAt != null) {
    throw new PricingValidationError('PRODUCT_NOT_FOUND', 'Selected product does not exist.')
  }

  // Validate material compatibility
  const allowedMaterials = new Set(product.allowedMaterialIds.map((id) => idToString(id)))
  let selectedMaterial: MaterialDoc | null = null
  if (sel.materialId) {
    const mat = params.materialMap.get(sel.materialId)
    if (!mat || mat.deletedAt != null || !mat.isActive) {
      throw new PricingValidationError('INVALID_MATERIAL', 'Selected material is unavailable.')
    }
    if (allowedMaterials.size > 0 && !allowedMaterials.has(sel.materialId)) {
      throw new PricingValidationError('INVALID_MATERIAL', 'Selected material is not allowed for this product.')
    }
    selectedMaterial = mat
  }

  // Validate finish compatibility (Finish.compatibleMaterialIds is the single source of truth)
  const allowedFinishes = new Set(product.allowedFinishIds.map((id) => idToString(id)))
  if (sel.finishId) {
    const fin = params.finishMap.get(sel.finishId)
    if (!fin || fin.deletedAt != null || !fin.isActive) {
      throw new PricingValidationError('INVALID_FINISH', 'Selected finish is unavailable.')
    }
    if (allowedFinishes.size > 0 && !allowedFinishes.has(sel.finishId)) {
      throw new PricingValidationError('INVALID_FINISH', 'Selected finish is not allowed for this product.')
    }
    if (selectedMaterial && fin.compatibleMaterialIds.length > 0) {
      const compatibleSet = new Set(fin.compatibleMaterialIds.map((id) => idToString(id)))
      if (!compatibleSet.has(idToString(selectedMaterial._id))) {
        throw new PricingValidationError('INVALID_FINISH', 'Selected finish is incompatible with the selected material.')
      }
    }
  }

  // Validate selected options belong to product, are active, and are compatible
  for (const optId of sel.selectedOptionIds) {
    const opt = params.optionMap.get(optId)
    if (!opt || opt.deletedAt != null || !opt.isActive) {
      throw new PricingValidationError('INVALID_OPTION', 'Selected product option is unavailable.')
    }
    if (idToString(opt.productId) !== sel.productId) {
      throw new PricingValidationError('INVALID_OPTION', 'Selected option does not belong to this product.')
    }
    if (sel.materialId && opt.allowedMaterialIds.length > 0) {
      const optMats = new Set(opt.allowedMaterialIds.map((id) => idToString(id)))
      if (!optMats.has(sel.materialId)) {
        throw new PricingValidationError('INVALID_OPTION', 'Selected option is incompatible with the chosen material.')
      }
    }
    if (sel.finishId && opt.allowedFinishIds.length > 0) {
      const optFins = new Set(opt.allowedFinishIds.map((id) => idToString(id)))
      if (!optFins.has(sel.finishId)) {
        throw new PricingValidationError('INVALID_OPTION', 'Selected option is incompatible with the chosen finish.')
      }
    }
  }

  // Validate dimensions against trusted product constraints
  validateSelectionDimensions(product, sel.dimensions)

  const versionId = params.pricingVersion ? idToString(params.pricingVersion._id) : null
  const versionNumber = params.pricingVersion ? params.pricingVersion.versionNumber : null

  const buildQuotationRequired = (note: string): LineItemEstimateResult => ({
    selectionId: sel.selectionId ?? null,
    productId: sel.productId,
    productName: product.name,
    pricingVersionId: versionId,
    pricingVersionNumber: versionNumber,
    pricingMethod: product.pricingMethod,
    status: 'QUOTATION_REQUIRED',
    effectiveQuantity: null,
    unitLabel: null,
    ratePaise: null,
    baseSubtotalPaise: null,
    minChargeAppliedPaise: null,
    effectiveBasePaise: null,
    materialAdjustmentPaise: 0,
    finishAdjustmentPaise: 0,
    optionsAdjustmentPaise: 0,
    additionalChargesPaise: 0,
    installationChargePaise: 0,
    discountPaise: 0,
    componentCostPaise: null,
    notes: [note],
  })

  if (product.pricingMethod === 'CUSTOM_QUOTE') {
    return buildQuotationRequired('Custom quotation required for this bespoke product.')
  }

  // Validate effective quantity even if version/rule is missing so invalid inputs fail fast
  const qtyResult = calculateEffectiveQuantity(product.pricingMethod, sel.dimensions, sel.quantity)
  if (!qtyResult) {
    return buildQuotationRequired('Custom quotation required.')
  }

  if (!params.pricingVersion || !versionId) {
    return buildQuotationRequired('Quotation required — no active published rate card.')
  }

  const rule = resolveApprovedPricingRule(params.pricingRules, versionId, product)
  if (!rule || rule.ratePaise === null) {
    return buildQuotationRequired('Quotation required — approved pricing rule unavailable.')
  }

  const { effectiveQuantity, defaultUnitLabel } = qtyResult
  const baseSubtotalPaise = multiplyQuantityByPaiseRate(effectiveQuantity, rule.ratePaise)

  const minChargeAppliedPaise =
    rule.minChargePaise != null && rule.minChargePaise > baseSubtotalPaise
      ? rule.minChargePaise
      : null
  const effectiveBasePaise = minChargeAppliedPaise ?? baseSubtotalPaise

  const materialAdjMeta =
    sel.materialId && rule.materialAdjustments ? rule.materialAdjustments[sel.materialId] : null
  const finishAdjMeta =
    sel.finishId && rule.finishAdjustments ? rule.finishAdjustments[sel.finishId] : null

  const materialAdjustmentPaise = computeAdjustmentPaise(
    materialAdjMeta,
    effectiveBasePaise,
    effectiveQuantity
  )
  const finishAdjustmentPaise = computeAdjustmentPaise(
    finishAdjMeta,
    effectiveBasePaise,
    effectiveQuantity
  )

  // Schema gap documented: ProductOptionDoc has no priceDeltaPaise yet; additionalCharges & discounts not in Milestone 2 schema.
  const optionsAdjustmentPaise = 0
  const additionalChargesPaise = 0
  const discountPaise = 0

  const componentCostPaise =
    effectiveBasePaise +
    materialAdjustmentPaise +
    finishAdjustmentPaise +
    optionsAdjustmentPaise +
    additionalChargesPaise

  // Installation percentage base is explicitly defined as componentCostPaise
  const installationChargePaise = computeAdjustmentPaise(
    rule.installationAdjustment,
    componentCostPaise,
    effectiveQuantity
  )

  const notes: string[] = []
  if (minChargeAppliedPaise !== null) {
    notes.push('Minimum charge floor applied.')
  }

  return {
    selectionId: sel.selectionId ?? null,
    productId: sel.productId,
    productName: product.name,
    pricingVersionId: versionId,
    pricingVersionNumber: versionNumber,
    pricingMethod: rule.pricingMethod,
    status: 'PRICED',
    effectiveQuantity,
    unitLabel: rule.unitLabel || defaultUnitLabel,
    ratePaise: rule.ratePaise,
    baseSubtotalPaise,
    minChargeAppliedPaise,
    effectiveBasePaise,
    materialAdjustmentPaise,
    finishAdjustmentPaise,
    optionsAdjustmentPaise,
    additionalChargesPaise,
    installationChargePaise,
    discountPaise,
    componentCostPaise,
    notes,
  }
}

// ---------------------------------------------------------------------------
// 6. Project-Level Estimate Orchestration (Pure, Deterministic, Zero I/O)
// ---------------------------------------------------------------------------

export function calculateProjectEstimate(
  input: CalculateProjectEstimateInput
): ProjectEstimateResult {
  const versionResolution = resolveEffectivePricingVersion(
    input.pricingVersions,
    input.calculatedAt
  )
  const activeVersion =
    versionResolution.status === 'RESOLVED' ? versionResolution.version : null

  const productMap = new Map(input.products.map((p) => [idToString(p._id), p]))
  const materialMap = new Map(input.materials.map((m) => [idToString(m._id), m]))
  const finishMap = new Map(input.finishes.map((f) => [idToString(f._id), f]))
  const optionMap = new Map(input.options.map((o) => [idToString(o._id), o]))

  const lineItems = input.selections.map((selection) =>
    calculateLineItemEstimate({
      selection,
      productMap,
      materialMap,
      finishMap,
      optionMap,
      pricingVersion: activeVersion,
      pricingRules: input.pricingRules,
    })
  )

  let subtotalPaise = 0
  let installationTotalPaise = 0
  let additionalChargesTotalPaise = 0
  let discountTotalPaise = 0
  let pricedCount = 0
  let customQuoteCount = 0

  for (const item of lineItems) {
    if (item.status === 'PRICED' && item.componentCostPaise !== null) {
      pricedCount += 1
      subtotalPaise += item.componentCostPaise
      installationTotalPaise += item.installationChargePaise
      additionalChargesTotalPaise += item.additionalChargesPaise
      discountTotalPaise += item.discountPaise
    } else {
      customQuoteCount += 1
    }
  }

  const hasCustomQuoteItems = customQuoteCount > 0

  let status: ProjectEstimateStatus
  if (lineItems.length === 0 || pricedCount === 0) {
    status = 'QUOTATION_REQUIRED'
  } else if (hasCustomQuoteItems) {
    status = 'PARTIAL'
  } else {
    status = 'COMPLETE'
  }

  const rawTotal =
    subtotalPaise + installationTotalPaise + additionalChargesTotalPaise - discountTotalPaise
  const estimatedTotalPaise = status === 'QUOTATION_REQUIRED' ? null : Math.max(0, rawTotal)

  const disclaimer =
    status === 'PARTIAL'
      ? 'Partial indicative estimate: one or more selected items require a custom quotation. Final pricing is subject to 3D laser site measurement and applicable taxes.'
      : status === 'QUOTATION_REQUIRED'
      ? 'Quotation required: please request a bespoke consultation for an authoritative estimate.'
      : 'Indicative estimate subject to 3D laser site measurement and applicable taxes.'

  return {
    currency: MONEY_CURRENCY,
    pricingVersionId: activeVersion ? idToString(activeVersion._id) : null,
    pricingVersionNumber: activeVersion ? activeVersion.versionNumber : null,
    calculatedAt: input.calculatedAt.toISOString(),
    status,
    isPartial: status === 'PARTIAL',
    hasCustomQuoteItems,
    lineItems,
    subtotalPaise,
    installationTotalPaise,
    additionalChargesTotalPaise,
    discountTotalPaise,
    estimatedTotalPaise,
    taxPolicyStatus: 'NOT_CONFIGURED',
    disclaimer,
  }
}
