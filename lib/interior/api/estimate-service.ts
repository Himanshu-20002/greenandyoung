import { ObjectId, type Db } from 'mongodb'
import { getInteriorCollections, parseObjectId } from '@/lib/interior/collections'
import {
  calculateProjectEstimate,
  PricingValidationError,
  resolveApprovedPricingRule,
  resolveEffectivePricingVersion,
  type EstimateSelectionInput,
  type ProjectEstimateResult,
} from '@/lib/interior/pricing-engine'
import type { PricingRuleDoc, PricingVersionDoc, ProductDoc } from '@/lib/interior/types'

/**
 * Loads the currently active published PricingVersion (if uniquely resolved)
 * and its approved PricingRules, indexed by productId string.
 */
export async function loadActivePricingSnapshot(
  asOf: Date = new Date(),
  dbOverride?: Db
): Promise<{
  activeVersion: PricingVersionDoc | null
  rules: PricingRuleDoc[]
  ruleByProductId: Map<string, PricingRuleDoc>
}> {
  const { pricingVersions, pricingRules } = await getInteriorCollections(dbOverride)
  const versions = await pricingVersions.find({ status: 'PUBLISHED' }).toArray()
  const resolution = resolveEffectivePricingVersion(versions, asOf)

  if (resolution.status !== 'RESOLVED' || !resolution.version) {
    return { activeVersion: null, rules: [], ruleByProductId: new Map() }
  }

  const rules = await pricingRules
    .find({
      pricingVersionId: resolution.version._id,
      status: 'APPROVED',
      deletedAt: null,
    })
    .toArray()

  const ruleByProductId = new Map<string, PricingRuleDoc>()
  for (const rule of rules) {
    ruleByProductId.set(rule.productId.toString(), rule)
  }

  return { activeVersion: resolution.version, rules, ruleByProductId }
}

/**
 * Computes a safe public indicative pricing summary for catalogue cards/details.
 * Never invents prices — returns QUOTATION_REQUIRED when no approved rule exists.
 */
export function buildPublicProductPricingSummary(
  product: Pick<ProductDoc, '_id' | 'pricingMethod'>,
  activeVersion: PricingVersionDoc | null,
  rules: readonly PricingRuleDoc[]
): {
  status: 'PRICED' | 'QUOTATION_REQUIRED'
  pricingMethod: ProductDoc['pricingMethod']
  ratePaise: number | null
  minChargePaise: number | null
  unitLabel: string | null
  currency: 'INR'
  pricingVersionNumber: number | null
} {
  if (!activeVersion || product.pricingMethod === 'CUSTOM_QUOTE') {
    return {
      status: 'QUOTATION_REQUIRED',
      pricingMethod: product.pricingMethod,
      ratePaise: null,
      minChargePaise: null,
      unitLabel: null,
      currency: 'INR',
      pricingVersionNumber: activeVersion?.versionNumber ?? null,
    }
  }

  const rule = resolveApprovedPricingRule(
    rules,
    activeVersion._id.toString(),
    product as ProductDoc
  )

  if (!rule || rule.ratePaise === null) {
    return {
      status: 'QUOTATION_REQUIRED',
      pricingMethod: product.pricingMethod,
      ratePaise: null,
      minChargePaise: null,
      unitLabel: null,
      currency: 'INR',
      pricingVersionNumber: activeVersion.versionNumber,
    }
  }

  return {
    status: 'PRICED',
    pricingMethod: rule.pricingMethod,
    ratePaise: rule.ratePaise,
    minChargePaise: rule.minChargePaise ?? null,
    unitLabel: rule.unitLabel ?? null,
    currency: 'INR',
    pricingVersionNumber: activeVersion.versionNumber,
  }
}

/**
 * Mode A: Single-product live estimate preview.
 * Only allows published, non-deleted products.
 */
export async function computeSingleProductEstimate(
  selection: EstimateSelectionInput,
  calculatedAt: Date = new Date(),
  dbOverride?: Db
): Promise<ProjectEstimateResult> {
  const productObjectId = parseObjectId(selection.productId, 'productId')
  const cols = await getInteriorCollections(dbOverride)

  const product = await cols.products.findOne({
    _id: productObjectId,
    deletedAt: null,
    isPublished: true,
  })
  if (!product) {
    throw new PricingValidationError('PRODUCT_NOT_FOUND', 'Selected product does not exist.')
  }

  const materialIds = selection.materialId
    ? [parseObjectId(selection.materialId, 'materialId')]
    : []
  const finishIds = selection.finishId ? [parseObjectId(selection.finishId, 'finishId')] : []
  const optionIds = (selection.selectedOptionIds ?? []).map((id, i) =>
    parseObjectId(id, `selectedOptionIds[${i}]`)
  )

  const [versions, materials, finishes, options] = await Promise.all([
    cols.pricingVersions.find({ status: 'PUBLISHED' }).toArray(),
    materialIds.length > 0
      ? cols.materials.find({ _id: { $in: materialIds }, deletedAt: null }).toArray()
      : Promise.resolve([]),
    finishIds.length > 0
      ? cols.finishes.find({ _id: { $in: finishIds }, deletedAt: null }).toArray()
      : Promise.resolve([]),
    optionIds.length > 0
      ? cols.productOptions.find({ _id: { $in: optionIds }, deletedAt: null }).toArray()
      : Promise.resolve([]),
  ])

  const versionRes = resolveEffectivePricingVersion(versions, calculatedAt)
  const rules =
    versionRes.status === 'RESOLVED' && versionRes.version
      ? await cols.pricingRules
          .find({
            pricingVersionId: versionRes.version._id,
            productId: product._id,
            status: 'APPROVED',
            deletedAt: null,
          })
          .toArray()
      : []

  return calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products: [product],
    materials,
    finishes,
    options,
    selections: [selection],
    calculatedAt,
  })
}

/**
 * Mode B: Full project estimate from persisted CustomerProject selections.
 * Loads all referenced catalogue entities and active published rate card from MongoDB.
 */
export async function computeProjectEstimateById(
  projectId: string,
  calculatedAt: Date = new Date(),
  dbOverride?: Db
): Promise<ProjectEstimateResult> {
  const pid = parseObjectId(projectId, 'projectId')
  const cols = await getInteriorCollections(dbOverride)

  const selectionDocs = await cols.projectSelections
    .find({ projectId: pid, deletedAt: null })
    .sort({ createdAt: 1 })
    .toArray()

  if (selectionDocs.length === 0) {
    const versions = await cols.pricingVersions.find({ status: 'PUBLISHED' }).toArray()
    return calculateProjectEstimate({
      pricingVersions: versions,
      pricingRules: [],
      products: [],
      materials: [],
      finishes: [],
      options: [],
      selections: [],
      calculatedAt,
    })
  }

  const productIds = Array.from(new Set(selectionDocs.map((s) => s.productId.toString()))).map(
    (id) => new ObjectId(id)
  )
  const materialIds = Array.from(
    new Set(
      selectionDocs
        .map((s) => s.materialId?.toString())
        .filter((id): id is string => Boolean(id))
    )
  ).map((id) => new ObjectId(id))
  const finishIds = Array.from(
    new Set(
      selectionDocs
        .map((s) => s.finishId?.toString())
        .filter((id): id is string => Boolean(id))
    )
  ).map((id) => new ObjectId(id))
  const optionIds = Array.from(
    new Set(selectionDocs.flatMap((s) => s.selectedOptionIds.map((oid) => oid.toString())))
  ).map((id) => new ObjectId(id))

  const [versions, products, materials, finishes, options] = await Promise.all([
    cols.pricingVersions.find({ status: 'PUBLISHED' }).toArray(),
    cols.products.find({ _id: { $in: productIds }, deletedAt: null }).toArray(),
    materialIds.length > 0
      ? cols.materials.find({ _id: { $in: materialIds }, deletedAt: null }).toArray()
      : Promise.resolve([]),
    finishIds.length > 0
      ? cols.finishes.find({ _id: { $in: finishIds }, deletedAt: null }).toArray()
      : Promise.resolve([]),
    optionIds.length > 0
      ? cols.productOptions.find({ _id: { $in: optionIds }, deletedAt: null }).toArray()
      : Promise.resolve([]),
  ])

  const versionRes = resolveEffectivePricingVersion(versions, calculatedAt)
  const rules =
    versionRes.status === 'RESOLVED' && versionRes.version
      ? await cols.pricingRules
          .find({
            pricingVersionId: versionRes.version._id,
            productId: { $in: productIds },
            status: 'APPROVED',
            deletedAt: null,
          })
          .toArray()
      : []

  const engineSelections: EstimateSelectionInput[] = selectionDocs.map((s) => ({
    selectionId: s._id.toString(),
    productId: s.productId.toString(),
    materialId: s.materialId ? s.materialId.toString() : null,
    finishId: s.finishId ? s.finishId.toString() : null,
    selectedOptionIds: s.selectedOptionIds.map((oid) => oid.toString()),
    dimensions: s.dimensions ?? null,
    quantity: s.quantity,
  }))

  return calculateProjectEstimate({
    pricingVersions: versions,
    pricingRules: rules,
    products,
    materials,
    finishes,
    options,
    selections: engineSelections,
    calculatedAt,
  })
}
