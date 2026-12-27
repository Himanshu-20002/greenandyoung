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
  createMaterialSchema,
  updateMaterialSchema,
  type CreateMaterialInput,
  type UpdateMaterialInput,
} from '../schemas'
import type { MaterialDoc } from '../types'

export type MaterialRecord = Omit<MaterialDoc, '_id'> & { id: string }

export async function listMaterials(
  options: { activeOnly?: boolean } = {},
  dbOverride?: Db
): Promise<MaterialRecord[]> {
  const { materials } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.activeOnly) filter.isActive = true

  const docs = await materials.find(filter).sort({ sortOrder: 1, name: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function getMaterialById(
  id: string,
  dbOverride?: Db
): Promise<MaterialRecord | null> {
  const _id = parseObjectId(id, 'materialId')
  const { materials } = await getInteriorCollections(dbOverride)
  const doc = await materials.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function createMaterial(
  input: CreateMaterialInput,
  dbOverride?: Db
): Promise<MaterialRecord> {
  const validated = createMaterialSchema.parse(input)
  const { materials } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: MaterialDoc = {
    _id: new ObjectId(),
    name: validated.name,
    slug: validated.slug,
    category: validated.category,
    tier: validated.tier ?? null,
    description: validated.description,
    image: validated.image ?? null,
    isActive: validated.isActive,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await materials.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create material.')
  }
}

export async function updateMaterial(
  id: string,
  input: UpdateMaterialInput,
  dbOverride?: Db
): Promise<MaterialRecord> {
  const _id = parseObjectId(id, 'materialId')
  const validated = updateMaterialSchema.parse(input)
  const { materials } = await getInteriorCollections(dbOverride)

  try {
    const updated = await materials.findOneAndUpdate(
      { _id, deletedAt: null },
      { $set: { ...validated, updatedAt: new Date() } },
      { returnDocument: 'after' }
    )
    if (!updated) {
      throw new InteriorDataError('NOT_FOUND', 'Material not found.')
    }
    return normalizeDoc(updated)
  } catch (error) {
    rethrowMongoError(error, 'Failed to update material.')
  }
}

export async function softDeleteMaterial(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'materialId')
  const { materials } = await getInteriorCollections(dbOverride)
  const res = await materials.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), isActive: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}
