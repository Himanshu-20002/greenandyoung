import type { NextRequest } from 'next/server'
import { getInteriorCollections, parseObjectId } from '@/lib/interior/collections'
import {
  buildPublicProductPricingSummary,
  loadActivePricingSnapshot,
} from '@/lib/interior/api/estimate-service'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  PUBLIC_CATALOGUE_CACHE_HEADERS,
} from '@/lib/interior/api/responses'

const OBJECT_ID_RE = /^[a-f\d]{24}$/i

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const identifier = id?.trim()
    if (!identifier) {
      throw new InteriorApiError(400, 'INVALID_ID', 'Product identifier is required.')
    }

    const cols = await getInteriorCollections()
    const query = OBJECT_ID_RE.test(identifier)
      ? { _id: parseObjectId(identifier, 'productId'), deletedAt: null, isPublished: true }
      : { slug: identifier.toLowerCase(), deletedAt: null, isPublished: true }

    const product = await cols.products.findOne(query)
    if (!product) {
      throw new InteriorApiError(404, 'NOT_FOUND', 'Product not found.')
    }

    const [room, images, materials, finishes, options, pricingSnapshot] = await Promise.all([
      cols.roomCategories.findOne({ _id: product.roomCategoryId, deletedAt: null }),
      cols.productImages
        .find({ productId: product._id, deletedAt: null })
        .sort({ isPrimary: -1, sortOrder: 1 })
        .toArray(),
      product.allowedMaterialIds.length > 0
        ? cols.materials
            .find({ _id: { $in: product.allowedMaterialIds }, deletedAt: null, isActive: true })
            .sort({ sortOrder: 1, name: 1 })
            .toArray()
        : Promise.resolve([]),
      product.allowedFinishIds.length > 0
        ? cols.finishes
            .find({ _id: { $in: product.allowedFinishIds }, deletedAt: null, isActive: true })
            .sort({ sortOrder: 1, name: 1 })
            .toArray()
        : Promise.resolve([]),
      cols.productOptions
        .find({ productId: product._id, deletedAt: null, isActive: true })
        .sort({ sortOrder: 1, name: 1 })
        .toArray(),
      loadActivePricingSnapshot(),
    ])

    return apiSuccess({
      id: product._id.toString(),
      roomCategoryId: product.roomCategoryId.toString(),
      roomCategory: room
        ? {
            id: room._id.toString(),
            name: room.name,
            slug: room.slug,
            defaultDimensionUnit: room.defaultDimensionUnit,
          }
        : null,
      name: product.name,
      slug: product.slug,
      sku: product.sku ?? null,
      tier: product.tier ?? null,
      description: product.description,
      pricingMethod: product.pricingMethod,
      defaultMaterialId: product.defaultMaterialId?.toString() ?? null,
      defaultFinishId: product.defaultFinishId?.toString() ?? null,
      dimensionConstraints: product.dimensionConstraints ?? null,
      isFeatured: product.isFeatured,
      sortOrder: product.sortOrder,
      images: images.map((img) => ({
        id: img._id.toString(),
        storageProvider: img.storageProvider ?? 'CLOUDINARY',
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        staticAssetId: img.staticAssetId ?? null,
        secureUrl: img.secureUrl,
        altText: img.altText,
        materialId: img.materialId?.toString() ?? null,
        finishId: img.finishId?.toString() ?? null,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
      })),
      allowedMaterials: materials.map((m) => ({
        id: m._id.toString(),
        name: m.name,
        slug: m.slug,
        category: m.category,
        tier: m.tier ?? null,
        description: m.description,
        image: m.image ?? null,
      })),
      allowedFinishes: finishes.map((f) => ({
        id: f._id.toString(),
        name: f.name,
        slug: f.slug,
        description: f.description,
        compatibleMaterialIds: f.compatibleMaterialIds.map((mid) => mid.toString()),
        colourPalette: f.colourPalette,
        image: f.image ?? null,
      })),
      options: options.map((o) => ({
        id: o._id.toString(),
        name: o.name,
        description: o.description ?? null,
        optionType: o.optionType,
        isRequired: o.isRequired,
        allowedMaterialIds: o.allowedMaterialIds.map((mid) => mid.toString()),
        allowedFinishIds: o.allowedFinishIds.map((fid) => fid.toString()),
      })),
      pricing: buildPublicProductPricingSummary(
        product,
        pricingSnapshot.activeVersion,
        pricingSnapshot.rules
      ),
    }, { headers: PUBLIC_CATALOGUE_CACHE_HEADERS })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: false })
  }
}
