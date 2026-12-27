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
  createInteriorPackageSchema,
  createPackageInclusionSchema,
  updateInteriorPackageSchema,
  type CreateInteriorPackageInput,
  type CreatePackageInclusionInput,
  type UpdateInteriorPackageInput,
} from '../schemas'
import type { InteriorPackageDoc, PackageInclusionDoc } from '../types'

export type InteriorPackageRecord = Omit<InteriorPackageDoc, '_id'> & { id: string }
export type PackageInclusionRecord = Omit<PackageInclusionDoc, '_id'> & { id: string }

export async function listInteriorPackages(
  options: { activeOnly?: boolean } = {},
  dbOverride?: Db
): Promise<InteriorPackageRecord[]> {
  const { packages } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.activeOnly) filter.isActive = true

  const docs = await packages.find(filter).sort({ sortOrder: 1, name: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function getInteriorPackageById(
  id: string,
  dbOverride?: Db
): Promise<InteriorPackageRecord | null> {
  const _id = parseObjectId(id, 'packageId')
  const { packages } = await getInteriorCollections(dbOverride)
  const doc = await packages.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function createInteriorPackage(
  input: CreateInteriorPackageInput,
  dbOverride?: Db
): Promise<InteriorPackageRecord> {
  const validated = createInteriorPackageSchema.parse(input)
  const { packages } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: InteriorPackageDoc = {
    _id: new ObjectId(),
    name: validated.name,
    slug: validated.slug,
    description: validated.description,
    image: validated.image ?? null,
    isActive: validated.isActive,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await packages.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create interior package.')
  }
}

export async function updateInteriorPackage(
  id: string,
  input: UpdateInteriorPackageInput,
  dbOverride?: Db
): Promise<InteriorPackageRecord> {
  const _id = parseObjectId(id, 'packageId')
  const validated = updateInteriorPackageSchema.parse(input)
  const { packages } = await getInteriorCollections(dbOverride)

  try {
    const updated = await packages.findOneAndUpdate(
      { _id, deletedAt: null },
      { $set: { ...validated, updatedAt: new Date() } },
      { returnDocument: 'after' }
    )
    if (!updated) {
      throw new InteriorDataError('NOT_FOUND', 'Interior package not found.')
    }
    return normalizeDoc(updated)
  } catch (error) {
    rethrowMongoError(error, 'Failed to update interior package.')
  }
}

export async function softDeleteInteriorPackage(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'packageId')
  const { packages } = await getInteriorCollections(dbOverride)
  const res = await packages.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), isActive: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}

export async function listPackageInclusions(
  packageId: string,
  dbOverride?: Db
): Promise<PackageInclusionRecord[]> {
  const pid = parseObjectId(packageId, 'packageId')
  const { packageInclusions } = await getInteriorCollections(dbOverride)
  const docs = await packageInclusions
    .find({ packageId: pid, deletedAt: null })
    .sort({ sortOrder: 1 })
    .toArray()
  return normalizeDocs(docs)
}

export async function createPackageInclusion(
  input: CreatePackageInclusionInput,
  dbOverride?: Db
): Promise<PackageInclusionRecord> {
  const validated = createPackageInclusionSchema.parse(input)
  const { packageInclusions } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: PackageInclusionDoc = {
    _id: new ObjectId(),
    packageId: parseObjectId(validated.packageId, 'packageId'),
    productId: parseObjectId(validated.productId, 'productId'),
    quantity: validated.quantity,
    notes: validated.notes ?? null,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await packageInclusions.insertOne(doc)
  return normalizeDoc(doc)
}
