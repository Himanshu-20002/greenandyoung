import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  InteriorDataError,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
  parseObjectIdArray,
  rethrowMongoError,
} from '../collections'
import {
  createFinishSchema,
  updateFinishSchema,
  type CreateFinishInput,
  type UpdateFinishInput,
} from '../schemas'
import type { FinishDoc } from '../types'

export type FinishRecord = Omit<FinishDoc, '_id'> & { id: string }

export async function listFinishes(
  options: { activeOnly?: boolean; compatibleMaterialId?: string } = {},
  dbOverride?: Db
): Promise<FinishRecord[]> {
  const { finishes } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.activeOnly) filter.isActive = true
  if (options.compatibleMaterialId) {
    filter.compatibleMaterialIds = parseObjectId(options.compatibleMaterialId, 'compatibleMaterialId')
  }

  const docs = await finishes.find(filter).sort({ sortOrder: 1, name: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function getFinishById(
  id: string,
  dbOverride?: Db
): Promise<FinishRecord | null> {
  const _id = parseObjectId(id, 'finishId')
  const { finishes } = await getInteriorCollections(dbOverride)
  const doc = await finishes.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function createFinish(
  input: CreateFinishInput,
  dbOverride?: Db
): Promise<FinishRecord> {
  const validated = createFinishSchema.parse(input)
  const { finishes } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: FinishDoc = {
    _id: new ObjectId(),
    name: validated.name,
    slug: validated.slug,
    description: validated.description,
    compatibleMaterialIds: parseObjectIdArray(validated.compatibleMaterialIds, 'compatibleMaterialIds'),
    colourPalette: validated.colourPalette,
    image: validated.image ?? null,
    isActive: validated.isActive,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await finishes.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create finish.')
  }
}

export async function updateFinish(
  id: string,
  input: UpdateFinishInput,
  dbOverride?: Db
): Promise<FinishRecord> {
  const _id = parseObjectId(id, 'finishId')
  const validated = updateFinishSchema.parse(input)
  const { finishes } = await getInteriorCollections(dbOverride)

  const updateSet: Record<string, unknown> = { updatedAt: new Date() }
  if (validated.name !== undefined) updateSet.name = validated.name
  if (validated.slug !== undefined) updateSet.slug = validated.slug
  if (validated.description !== undefined) updateSet.description = validated.description
  if (validated.compatibleMaterialIds !== undefined) {
    updateSet.compatibleMaterialIds = parseObjectIdArray(
      validated.compatibleMaterialIds,
      'compatibleMaterialIds'
    )
  }
  if (validated.colourPalette !== undefined) updateSet.colourPalette = validated.colourPalette
  if (validated.image !== undefined) updateSet.image = validated.image
  if (validated.isActive !== undefined) updateSet.isActive = validated.isActive
  if (validated.sortOrder !== undefined) updateSet.sortOrder = validated.sortOrder

  try {
    const updated = await finishes.findOneAndUpdate(
      { _id, deletedAt: null },
      { $set: updateSet },
      { returnDocument: 'after' }
    )
    if (!updated) {
      throw new InteriorDataError('NOT_FOUND', 'Finish not found.')
    }
    return normalizeDoc(updated)
  } catch (error) {
    rethrowMongoError(error, 'Failed to update finish.')
  }
}

export async function softDeleteFinish(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'finishId')
  const { finishes } = await getInteriorCollections(dbOverride)
  const res = await finishes.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), isActive: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}
