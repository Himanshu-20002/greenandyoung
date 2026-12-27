import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  InteriorDataError,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
  parseObjectIdArray,
  parseOptionalObjectId,
  rethrowMongoError,
} from '../collections'
import {
  createProductImageSchema,
  createProductSchema,
  updateProductImageSchema,
  updateProductSchema,
  type CreateProductImageInput,
  type CreateProductInput,
  type UpdateProductImageInput,
  type UpdateProductInput,
} from '../schemas'
import type { ProductDoc, ProductImageDoc } from '../types'

export type ProductRecord = Omit<ProductDoc, '_id'> & { id: string }
export type ProductImageRecord = Omit<ProductImageDoc, '_id'> & { id: string }

export async function listProducts(
  options: { roomCategoryId?: string; publishedOnly?: boolean; featuredOnly?: boolean } = {},
  dbOverride?: Db
): Promise<ProductRecord[]> {
  const { products } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.roomCategoryId) {
    filter.roomCategoryId = parseObjectId(options.roomCategoryId, 'roomCategoryId')
  }
  if (options.publishedOnly) filter.isPublished = true
  if (options.featuredOnly) filter.isFeatured = true

  const docs = await products.find(filter).sort({ sortOrder: 1, name: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function getProductById(
  id: string,
  dbOverride?: Db
): Promise<ProductRecord | null> {
  const _id = parseObjectId(id, 'productId')
  const { products } = await getInteriorCollections(dbOverride)
  const doc = await products.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function getProductBySlug(
  slug: string,
  dbOverride?: Db
): Promise<ProductRecord | null> {
  const { products } = await getInteriorCollections(dbOverride)
  const doc = await products.findOne({ slug: slug.trim().toLowerCase(), deletedAt: null })
  return normalizeDoc(doc)
}

export async function createProduct(
  input: CreateProductInput,
  dbOverride?: Db
): Promise<ProductRecord> {
  const validated = createProductSchema.parse(input)
  const { products } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: ProductDoc = {
    _id: new ObjectId(),
    roomCategoryId: parseObjectId(validated.roomCategoryId, 'roomCategoryId'),
    name: validated.name,
    slug: validated.slug,
    sku: validated.sku ?? null,
    tier: validated.tier ?? null,
    description: validated.description,
    pricingMethod: validated.pricingMethod,
    allowedMaterialIds: parseObjectIdArray(validated.allowedMaterialIds, 'allowedMaterialIds'),
    allowedFinishIds: parseObjectIdArray(validated.allowedFinishIds, 'allowedFinishIds'),
    defaultMaterialId: parseOptionalObjectId(validated.defaultMaterialId, 'defaultMaterialId'),
    defaultFinishId: parseOptionalObjectId(validated.defaultFinishId, 'defaultFinishId'),
    dimensionConstraints: validated.dimensionConstraints ?? null,
    isFeatured: validated.isFeatured,
    isPublished: validated.isPublished,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await products.insertOne(doc)
    return normalizeDoc(doc)
  } catch (error) {
    rethrowMongoError(error, 'Failed to create product.')
  }
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput,
  dbOverride?: Db
): Promise<ProductRecord> {
  const _id = parseObjectId(id, 'productId')
  const validated = updateProductSchema.parse(input)
  const { products } = await getInteriorCollections(dbOverride)

  const updateSet: Record<string, unknown> = { updatedAt: new Date() }
  if (validated.roomCategoryId !== undefined) {
    updateSet.roomCategoryId = parseObjectId(validated.roomCategoryId, 'roomCategoryId')
  }
  if (validated.name !== undefined) updateSet.name = validated.name
  if (validated.slug !== undefined) updateSet.slug = validated.slug
  if (validated.sku !== undefined) updateSet.sku = validated.sku
  if (validated.tier !== undefined) updateSet.tier = validated.tier
  if (validated.description !== undefined) updateSet.description = validated.description
  if (validated.pricingMethod !== undefined) updateSet.pricingMethod = validated.pricingMethod
  if (validated.allowedMaterialIds !== undefined) {
    updateSet.allowedMaterialIds = parseObjectIdArray(validated.allowedMaterialIds, 'allowedMaterialIds')
  }
  if (validated.allowedFinishIds !== undefined) {
    updateSet.allowedFinishIds = parseObjectIdArray(validated.allowedFinishIds, 'allowedFinishIds')
  }
  if (validated.defaultMaterialId !== undefined) {
    updateSet.defaultMaterialId = parseOptionalObjectId(validated.defaultMaterialId, 'defaultMaterialId')
  }
  if (validated.defaultFinishId !== undefined) {
    updateSet.defaultFinishId = parseOptionalObjectId(validated.defaultFinishId, 'defaultFinishId')
  }
  if (validated.dimensionConstraints !== undefined) {
    updateSet.dimensionConstraints = validated.dimensionConstraints
  }
  if (validated.isFeatured !== undefined) updateSet.isFeatured = validated.isFeatured
  if (validated.isPublished !== undefined) updateSet.isPublished = validated.isPublished
  if (validated.sortOrder !== undefined) updateSet.sortOrder = validated.sortOrder

  try {
    const updated = await products.findOneAndUpdate(
      { _id, deletedAt: null },
      { $set: updateSet },
      { returnDocument: 'after' }
    )
    if (!updated) {
      throw new InteriorDataError('NOT_FOUND', 'Product not found.')
    }
    return normalizeDoc(updated)
  } catch (error) {
    rethrowMongoError(error, 'Failed to update product.')
  }
}

export async function softDeleteProduct(id: string, dbOverride?: Db): Promise<boolean> {
  const _id = parseObjectId(id, 'productId')
  const { products } = await getInteriorCollections(dbOverride)
  const res = await products.updateOne(
    { _id, deletedAt: null },
    { $set: { deletedAt: new Date(), isPublished: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}

// Product Images
export async function listProductImages(
  productId: string,
  dbOverride?: Db
): Promise<ProductImageRecord[]> {
  const pid = parseObjectId(productId, 'productId')
  const { productImages } = await getInteriorCollections(dbOverride)
  const docs = await productImages
    .find({ productId: pid, deletedAt: null })
    .sort({ isPrimary: -1, sortOrder: 1 })
    .toArray()
  return normalizeDocs(docs)
}

export async function createProductImage(
  input: CreateProductImageInput,
  dbOverride?: Db
): Promise<ProductImageRecord> {
  const validated = createProductImageSchema.parse(input)
  const { productImages } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: ProductImageDoc = {
    _id: new ObjectId(),
    productId: parseObjectId(validated.productId, 'productId'),
    storageProvider: validated.storageProvider,
    cloudinaryPublicId: validated.cloudinaryPublicId ?? null,
    staticAssetId: validated.staticAssetId ?? null,
    secureUrl: validated.secureUrl,
    altText: validated.altText,
    materialId: parseOptionalObjectId(validated.materialId, 'materialId'),
    finishId: parseOptionalObjectId(validated.finishId, 'finishId'),
    isPrimary: validated.isPrimary,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await productImages.insertOne(doc)
  return normalizeDoc(doc)
}

export async function softDeleteProductImage(
  productId: string,
  imageId: string,
  dbOverride?: Db
): Promise<boolean> {
  const pid = parseObjectId(productId, 'productId')
  const _id = parseObjectId(imageId, 'productImageId')
  const { productImages } = await getInteriorCollections(dbOverride)
  const res = await productImages.updateOne(
    { _id, productId: pid, deletedAt: null },
    { $set: { deletedAt: new Date(), isPrimary: false, updatedAt: new Date() } }
  )
  return res.modifiedCount > 0
}

export async function updateProductImage(
  id: string,
  input: UpdateProductImageInput,
  dbOverride?: Db
): Promise<ProductImageRecord> {
  const _id = parseObjectId(id, 'productImageId')
  const validated = updateProductImageSchema.parse(input)
  const { productImages } = await getInteriorCollections(dbOverride)

  const updateSet: Record<string, unknown> = { updatedAt: new Date() }
  if (validated.cloudinaryPublicId !== undefined) updateSet.cloudinaryPublicId = validated.cloudinaryPublicId
  if (validated.secureUrl !== undefined) updateSet.secureUrl = validated.secureUrl
  if (validated.altText !== undefined) updateSet.altText = validated.altText
  if (validated.materialId !== undefined) {
    updateSet.materialId = parseOptionalObjectId(validated.materialId, 'materialId')
  }
  if (validated.finishId !== undefined) {
    updateSet.finishId = parseOptionalObjectId(validated.finishId, 'finishId')
  }
  if (validated.isPrimary !== undefined) updateSet.isPrimary = validated.isPrimary
  if (validated.sortOrder !== undefined) updateSet.sortOrder = validated.sortOrder

  const updated = await productImages.findOneAndUpdate(
    { _id, deletedAt: null },
    { $set: updateSet },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('NOT_FOUND', 'Product image not found.')
  }
  return normalizeDoc(updated)
}
