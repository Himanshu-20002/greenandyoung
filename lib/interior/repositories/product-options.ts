import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  InteriorDataError,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
  parseObjectIdArray,
} from '../collections'
import {
  createProductOptionSchema,
  updateProductOptionSchema,
  type CreateProductOptionInput,
  type UpdateProductOptionInput,
} from '../schemas'
import type { ProductOptionDoc } from '../types'

export type ProductOptionRecord = Omit<ProductOptionDoc, '_id'> & { id: string }

export async function listProductOptions(
  productId: string,
  options: { activeOnly?: boolean } = {},
  dbOverride?: Db
): Promise<ProductOptionRecord[]> {
  const pid = parseObjectId(productId, 'productId')
  const { productOptions } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { productId: pid, deletedAt: null }
  if (options.activeOnly) filter.isActive = true

  const docs = await productOptions.find(filter).sort({ sortOrder: 1, name: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function createProductOption(
  input: CreateProductOptionInput,
  dbOverride?: Db
): Promise<ProductOptionRecord> {
  const validated = createProductOptionSchema.parse(input)
  const { productOptions } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: ProductOptionDoc = {
    _id: new ObjectId(),
    productId: parseObjectId(validated.productId, 'productId'),
    name: validated.name,
    description: validated.description ?? null,
    optionType: validated.optionType,
    isRequired: validated.isRequired,
    isActive: validated.isActive,
    sortOrder: validated.sortOrder,
    allowedMaterialIds: parseObjectIdArray(validated.allowedMaterialIds, 'allowedMaterialIds'),
    allowedFinishIds: parseObjectIdArray(validated.allowedFinishIds, 'allowedFinishIds'),
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await productOptions.insertOne(doc)
  return normalizeDoc(doc)
}

export async function updateProductOption(
  id: string,
  input: UpdateProductOptionInput,
  dbOverride?: Db
): Promise<ProductOptionRecord> {
  const _id = parseObjectId(id, 'productOptionId')
  const validated = updateProductOptionSchema.parse(input)
  const { productOptions } = await getInteriorCollections(dbOverride)

  const updateSet: Record<string, unknown> = { updatedAt: new Date() }
  if (validated.name !== undefined) updateSet.name = validated.name
  if (validated.description !== undefined) updateSet.description = validated.description
  if (validated.optionType !== undefined) updateSet.optionType = validated.optionType
  if (validated.isRequired !== undefined) updateSet.isRequired = validated.isRequired
  if (validated.isActive !== undefined) updateSet.isActive = validated.isActive
  if (validated.sortOrder !== undefined) updateSet.sortOrder = validated.sortOrder
  if (validated.allowedMaterialIds !== undefined) {
    updateSet.allowedMaterialIds = parseObjectIdArray(validated.allowedMaterialIds, 'allowedMaterialIds')
  }
  if (validated.allowedFinishIds !== undefined) {
    updateSet.allowedFinishIds = parseObjectIdArray(validated.allowedFinishIds, 'allowedFinishIds')
  }

  const updated = await productOptions.findOneAndUpdate(
    { _id, deletedAt: null },
    { $set: updateSet },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('NOT_FOUND', 'Product option not found.')
  }
  return normalizeDoc(updated)
}

export async function softDeleteProductOption(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'productOptionId')
  const { productOptions } = await getInteriorCollections(dbOverride)
  const res = await productOptions.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), isActive: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}
