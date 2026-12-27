import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  InteriorDataError,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
  rethrowMongoError,
} from '../collections'
import {
  createPricingRuleSchema,
  createPricingVersionSchema,
  updatePricingRuleSchema,
  type CreatePricingRuleInput,
  type CreatePricingVersionInput,
  type UpdatePricingRuleInput,
} from '../schemas'
import type { PricingRuleDoc, PricingVersionDoc } from '../types'

export type PricingVersionRecord = Omit<PricingVersionDoc, '_id'> & { id: string }
export type PricingRuleRecord = Omit<PricingRuleDoc, '_id'> & { id: string }

/**
 * Data-access only for PricingVersion and PricingRule.
 * Pricing calculations and approval/publish workflows belong to Milestone 3.
 */
export async function listPricingVersions(dbOverride?: Db): Promise<PricingVersionRecord[]> {
  const { pricingVersions } = await getInteriorCollections(dbOverride)
  const docs = await pricingVersions.find({}).sort({ versionNumber: -1 }).toArray()
  return normalizeDocs(docs)
}

export async function getActivePublishedPricingVersion(
  asOf: Date = new Date(),
  dbOverride?: Db
): Promise<PricingVersionRecord | null> {
  const { pricingVersions } = await getInteriorCollections(dbOverride)
  const doc = await pricingVersions.findOne(
    {
      status: 'PUBLISHED',
      effectiveFrom: { $lte: asOf },
      $or: [{ effectiveTo: null }, { effectiveTo: { $exists: false } }, { effectiveTo: { $gte: asOf } }],
    },
    { sort: { effectiveFrom: -1, versionNumber: -1 } }
  )
  return normalizeDoc(doc)
}

export async function createPricingVersion(
  input: CreatePricingVersionInput,
  dbOverride?: Db
): Promise<PricingVersionRecord> {
  const validated = createPricingVersionSchema.parse(input)
  const { pricingVersions } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: PricingVersionDoc = {
    _id: new ObjectId(),
    name: validated.name,
    versionNumber: validated.versionNumber,
    status: validated.status,
    effectiveFrom: validated.effectiveFrom,
    effectiveTo: validated.effectiveTo ?? null,
    createdBy: parseObjectId(validated.createdBy, 'createdBy'),
    approvedBy: null,
    publishedBy: null,
    notes: validated.notes ?? null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await pricingVersions.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create pricing version.')
  }
}

export async function listPricingRulesByVersion(
  pricingVersionId: string,
  dbOverride?: Db
): Promise<PricingRuleRecord[]> {
  const vid = parseObjectId(pricingVersionId, 'pricingVersionId')
  const { pricingRules } = await getInteriorCollections(dbOverride)
  const docs = await pricingRules.find({ pricingVersionId: vid, deletedAt: null }).toArray()
  return normalizeDocs(docs)
}

export async function getPricingRuleForProduct(
  pricingVersionId: string,
  productId: string,
  dbOverride?: Db
): Promise<PricingRuleRecord | null> {
  const vid = parseObjectId(pricingVersionId, 'pricingVersionId')
  const pid = parseObjectId(productId, 'productId')
  const { pricingRules } = await getInteriorCollections(dbOverride)
  const doc = await pricingRules.findOne({
    pricingVersionId: vid,
    productId: pid,
    deletedAt: null,
  })
  return normalizeDoc(doc)
}

export async function createPricingRule(
  input: CreatePricingRuleInput,
  dbOverride?: Db
): Promise<PricingRuleRecord> {
  const validated = createPricingRuleSchema.parse(input)
  const { pricingRules } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: PricingRuleDoc = {
    _id: new ObjectId(),
    pricingVersionId: parseObjectId(validated.pricingVersionId, 'pricingVersionId'),
    productId: parseObjectId(validated.productId, 'productId'),
    pricingMethod: validated.pricingMethod,
    ratePaise: validated.ratePaise,
    minChargePaise: validated.minChargePaise ?? null,
    currency: validated.currency,
    unitLabel: validated.unitLabel ?? null,
    installationAdjustment: validated.installationAdjustment ?? null,
    materialAdjustments: validated.materialAdjustments ?? null,
    finishAdjustments: validated.finishAdjustments ?? null,
    status: validated.status,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await pricingRules.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create pricing rule.')
  }
}

export async function getPricingVersionById(
  id: string,
  dbOverride?: Db
): Promise<PricingVersionRecord | null> {
  const _id = parseObjectId(id, 'pricingVersionId')
  const { pricingVersions } = await getInteriorCollections(dbOverride)
  const doc = await pricingVersions.findOne({ _id })
  return normalizeDoc(doc)
}

export async function getPricingRuleById(
  id: string,
  dbOverride?: Db
): Promise<PricingRuleRecord | null> {
  const _id = parseObjectId(id, 'pricingRuleId')
  const { pricingRules } = await getInteriorCollections(dbOverride)
  const doc = await pricingRules.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function updatePricingVersion(
  id: string,
  input: {
    name?: string
    effectiveFrom?: Date
    effectiveTo?: Date | null
    notes?: string | null
    status?: 'DRAFT' | 'APPROVED' | 'SUPERSEDED'
    approvedBy?: string | null
  },
  dbOverride?: Db
): Promise<PricingVersionRecord> {
  const _id = parseObjectId(id, 'pricingVersionId')
  const { pricingVersions } = await getInteriorCollections(dbOverride)
  const existing = await pricingVersions.findOne({ _id })
  if (!existing) {
    throw new InteriorDataError('NOT_FOUND', 'Pricing version not found.')
  }
  if (existing.status === 'PUBLISHED' || existing.status === 'SUPERSEDED') {
    throw new InteriorDataError(
      'VALIDATION_ERROR',
      'Published or superseded pricing versions are immutable and cannot be edited in place.'
    )
  }

  const updateSet: Record<string, unknown> = { updatedAt: new Date() }
  if (input.name !== undefined) updateSet.name = input.name
  if (input.effectiveFrom !== undefined) updateSet.effectiveFrom = input.effectiveFrom
  if (input.effectiveTo !== undefined) updateSet.effectiveTo = input.effectiveTo
  if (input.notes !== undefined) updateSet.notes = input.notes
  if (input.status !== undefined) updateSet.status = input.status
  if (input.approvedBy !== undefined) {
    updateSet.approvedBy = input.approvedBy ? parseObjectId(input.approvedBy, 'approvedBy') : null
  }

  const updated = await pricingVersions.findOneAndUpdate(
    { _id, status: { $in: ['DRAFT', 'APPROVED'] } },
    { $set: updateSet },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('VALIDATION_ERROR', 'Pricing version could not be updated.')
  }
  return normalizeDoc(updated)
}

function dateRangesOverlap(
  aStart: Date,
  aEnd: Date | null | undefined,
  bStart: Date,
  bEnd: Date | null | undefined
): boolean {
  const aEndMs = aEnd ? aEnd.getTime() : Number.POSITIVE_INFINITY
  const bEndMs = bEnd ? bEnd.getTime() : Number.POSITIVE_INFINITY
  return aStart.getTime() <= bEndMs && bStart.getTime() <= aEndMs
}

export async function publishPricingVersion(
  id: string,
  actorUserId: string,
  dbOverride?: Db
): Promise<PricingVersionRecord> {
  const _id = parseObjectId(id, 'pricingVersionId')
  const publisherId = parseObjectId(actorUserId, 'publishedBy')
  const { pricingVersions } = await getInteriorCollections(dbOverride)

  const target = await pricingVersions.findOne({ _id })
  if (!target) {
    throw new InteriorDataError('NOT_FOUND', 'Pricing version not found.')
  }
  if (target.status === 'PUBLISHED') {
    throw new InteriorDataError('VALIDATION_ERROR', 'Pricing version is already published.')
  }
  if (target.status === 'SUPERSEDED') {
    throw new InteriorDataError('VALIDATION_ERROR', 'Superseded pricing versions cannot be published.')
  }
  if (target.effectiveTo && target.effectiveTo.getTime() < target.effectiveFrom.getTime()) {
    throw new InteriorDataError(
      'VALIDATION_ERROR',
      'effectiveTo must be on or after effectiveFrom.'
    )
  }

  // Enforce no overlapping active PUBLISHED effective windows
  const publishedVersions = await pricingVersions
    .find({ status: 'PUBLISHED', _id: { $ne: _id } })
    .toArray()

  const overlapping = publishedVersions.filter((v) =>
    dateRangesOverlap(target.effectiveFrom, target.effectiveTo, v.effectiveFrom, v.effectiveTo)
  )
  if (overlapping.length > 0) {
    throw new InteriorDataError(
      'DUPLICATE_KEY',
      'Cannot publish: effective date window overlaps an existing published pricing version.'
    )
  }

  const now = new Date()
  const updated = await pricingVersions.findOneAndUpdate(
    { _id, status: { $in: ['DRAFT', 'APPROVED'] } },
    {
      $set: {
        status: 'PUBLISHED',
        approvedBy: target.approvedBy ?? publisherId,
        publishedBy: publisherId,
        updatedAt: now,
      },
    },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('VALIDATION_ERROR', 'Pricing version could not be published.')
  }
  return normalizeDoc(updated)
}

export async function softDeletePricingRule(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'pricingRuleId')
  const { pricingRules } = await getInteriorCollections(dbOverride)
  const res = await pricingRules.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), status: 'ARCHIVED', updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}

export async function updatePricingRule(
  id: string,
  input: UpdatePricingRuleInput,
  dbOverride?: Db
): Promise<PricingRuleRecord> {
  const _id = parseObjectId(id, 'pricingRuleId')
  const validated = updatePricingRuleSchema.parse(input)
  const { pricingRules } = await getInteriorCollections(dbOverride)

  try {
    const updated = await pricingRules.findOneAndUpdate(
      { _id, deletedAt: null },
      { $set: { ...validated, updatedAt: new Date() } },
      { returnDocument: 'after' }
    )
    if (!updated) {
      throw new InteriorDataError('NOT_FOUND', 'Pricing rule not found.')
    }
    return normalizeDoc(updated)
  } catch (error) {
    rethrowMongoError(error, 'Failed to update pricing rule.')
  }
}
