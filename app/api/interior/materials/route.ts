import type { NextRequest } from 'next/server'
import { getInteriorCollections, parseObjectId } from '@/lib/interior/collections'
import { MATERIAL_CATEGORIES, type MaterialCategory } from '@/lib/interior/constants'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams
    const categoryParam = sp.get('category')?.trim().toUpperCase() || null
    const productIdParam = sp.get('productId')?.trim() || null
    const includeFinishes = sp.get('includeFinishes') === 'true'

    const cols = await getInteriorCollections()
    const filter: Record<string, unknown> = { deletedAt: null, isActive: true }

    if (categoryParam) {
      if (!MATERIAL_CATEGORIES.includes(categoryParam as MaterialCategory)) {
        throw new InteriorApiError(400, 'VALIDATION_ERROR', 'Invalid material category filter.')
      }
      filter.category = categoryParam
    }

    if (productIdParam) {
      const pid = parseObjectId(productIdParam, 'productId')
      const product = await cols.products.findOne({
        _id: pid,
        deletedAt: null,
        isPublished: true,
      })
      if (!product) {
        throw new InteriorApiError(404, 'NOT_FOUND', 'Product not found.')
      }
      if (product.allowedMaterialIds.length > 0) {
        filter._id = { $in: product.allowedMaterialIds }
      }
    }

    const materialDocs = await cols.materials
      .find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .toArray()

    const finishes = includeFinishes
      ? await cols.finishes
          .find({ deletedAt: null, isActive: true })
          .sort({ sortOrder: 1, name: 1 })
          .toArray()
      : []

    const data = materialDocs.map((m) => {
      const mid = m._id.toString()
      const compatibleFinishes = includeFinishes
        ? finishes
            .filter(
              (f) =>
                f.compatibleMaterialIds.length === 0 ||
                f.compatibleMaterialIds.some((id) => id.toString() === mid)
            )
            .map((f) => ({
              id: f._id.toString(),
              name: f.name,
              slug: f.slug,
              description: f.description,
              colourPalette: f.colourPalette,
              image: f.image ?? null,
            }))
        : undefined

      return {
        id: mid,
        name: m.name,
        slug: m.slug,
        category: m.category,
        tier: m.tier ?? null,
        description: m.description,
        image: m.image ?? null,
        sortOrder: m.sortOrder,
        ...(includeFinishes ? { compatibleFinishes } : {}),
      }
    })

    return apiSuccess(data, {
      meta: { total: data.length },
    })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: false })
  }
}
