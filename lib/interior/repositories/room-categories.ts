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
  createRoomCategorySchema,
  updateRoomCategorySchema,
  type CreateRoomCategoryInput,
  type UpdateRoomCategoryInput,
} from '../schemas'
import type { RoomCategoryDoc } from '../types'

export type RoomCategoryRecord = Omit<RoomCategoryDoc, '_id'> & { id: string }

export async function listRoomCategories(
  options: { activeOnly?: boolean } = {},
  dbOverride?: Db
): Promise<RoomCategoryRecord[]> {
  const { roomCategories } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.activeOnly) filter.isActive = true

  const docs = await roomCategories.find(filter).sort({ sortOrder: 1, name: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function getRoomCategoryById(
  id: string,
  dbOverride?: Db
): Promise<RoomCategoryRecord | null> {
  const _id = parseObjectId(id, 'roomCategoryId')
  const { roomCategories } = await getInteriorCollections(dbOverride)
  const doc = await roomCategories.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function getRoomCategoryBySlug(
  slug: string,
  dbOverride?: Db
): Promise<RoomCategoryRecord | null> {
  const { roomCategories } = await getInteriorCollections(dbOverride)
  const doc = await roomCategories.findOne({ slug: slug.trim().toLowerCase(), deletedAt: null })
  return normalizeDoc(doc)
}

export async function createRoomCategory(
  input: CreateRoomCategoryInput,
  dbOverride?: Db
): Promise<RoomCategoryRecord> {
  const validated = createRoomCategorySchema.parse(input)
  const { roomCategories } = await getInteriorCollections(dbOverride)
  const now = new Date()
  const doc: RoomCategoryDoc = {
    _id: new ObjectId(),
    name: validated.name,
    slug: validated.slug,
    description: validated.description,
    image: validated.image ?? null,
    defaultDimensionUnit: validated.defaultDimensionUnit,
    sortOrder: validated.sortOrder,
    isActive: validated.isActive,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await roomCategories.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create room category.')
  }
}

export async function updateRoomCategory(
  id: string,
  input: UpdateRoomCategoryInput,
  dbOverride?: Db
): Promise<RoomCategoryRecord> {
  const _id = parseObjectId(id, 'roomCategoryId')
  const validated = updateRoomCategorySchema.parse(input)
  const { roomCategories } = await getInteriorCollections(dbOverride)

  try {
    const updated = await roomCategories.findOneAndUpdate(
      { _id, deletedAt: null },
      { $set: { ...validated, updatedAt: new Date() } },
      { returnDocument: 'after' }
    )
    if (!updated) {
      throw new InteriorDataError('NOT_FOUND', 'Room category not found.')
    }
    return normalizeDoc(updated)
  } catch (error) {
    rethrowMongoError(error, 'Failed to update room category.')
  }
}

export async function softDeleteRoomCategory(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'roomCategoryId')
  const { roomCategories } = await getInteriorCollections(dbOverride)
  const res = await roomCategories.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), isActive: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}
