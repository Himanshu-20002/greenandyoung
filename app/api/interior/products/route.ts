import type { NextRequest } from 'next/server'
import { getInteriorCollections, parseObjectId } from '@/lib/interior/collections'
import { PRODUCT_TIERS, type ProductTier } from '@/lib/interior/constants'
import {
  buildPublicProductPricingSummary,
  loadActivePricingSnapshot,
} from '@/lib/interior/api/estimate-service'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parsePagination,
  PUBLIC_CATALOGUE_CACHE_HEADERS,
} from '@/lib/interior/api/responses'

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams
    const { page, limit, skip } = parsePagination(sp, { limit: 20, maxLimit: 40 })

    const roomIdParam = sp.get('roomId')?.trim() || null
    const roomSlugParam = sp.get('roomSlug')?.trim().toLowerCase() || null
    const searchParam = sp.get('search')?.trim() || null
    const tierParam = sp.get('tier')?.trim().toUpperCase() || null
    const featuredParam = sp.get('featured')

    const cols = await getInteriorCollections()
    const filter: Record<string, unknown> = {
      deletedAt: null,
      isPublished: true,
    }

    if (roomIdParam) {
      filter.roomCategoryId = parseObjectId(roomIdParam, 'roomId')
    } else if (roomSlugParam) {
      const room = await cols.roomCategories.findOne({
        slug: roomSlugParam,
        deletedAt: null,
        isActive: true,
      })
      if (!room) {
        return apiSuccess([], {
          meta: { page, limit, total: 0, totalPages: 0 },
        })
      }
      filter.roomCategoryId = room._id
    }

    if (tierParam) {
      if (!PRODUCT_TIERS.includes(tierParam as ProductTier)) {
        throw new InteriorApiError(400, 'VALIDATION_ERROR', 'Invalid tier filter.')
      }
      filter.tier = tierParam
    }

    if (featuredParam === 'true') {
      filter.isFeatured = true
    }

    if (searchParam) {
      const safeSearch = escapeRegex(searchParam.slice(0, 80))
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ]
    }

    const [productDocs, total, pricingSnapshot] = await Promise.all([
      cols.products
        .find(filter)
        .sort({ sortOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      cols.products.countDocuments(filter),
      loadActivePricingSnapshot(),
    ])

    const productIds = productDocs.map((p) => p._id)
    const images =
      productIds.length > 0
        ? await cols.productImages
            .find({ productId: { $in: productIds }, deletedAt: null })
            .sort({ isPrimary: -1, sortOrder: 1 })
            .toArray()
        : []

    const primaryImageByProductId = new Map<
      string,
      {
        secureUrl: string
        altText: string
        storageProvider: string
        cloudinaryPublicId: string | null
        staticAssetId: string | null
      }
    >()
    for (const img of images) {
      const pid = img.productId.toString()
      if (!primaryImageByProductId.has(pid)) {
        primaryImageByProductId.set(pid, {
          secureUrl: img.secureUrl,
          altText: img.altText,
          storageProvider: img.storageProvider ?? 'CLOUDINARY',
          cloudinaryPublicId: img.cloudinaryPublicId ?? null,
          staticAssetId: img.staticAssetId ?? null,
        })
      }
    }

    const data = productDocs.map((p) => {
      const pid = p._id.toString()
      return {
        id: pid,
        roomCategoryId: p.roomCategoryId.toString(),
        name: p.name,
        slug: p.slug,
        sku: p.sku ?? null,
        tier: p.tier ?? null,
        description: p.description,
        pricingMethod: p.pricingMethod,
        dimensionConstraints: p.dimensionConstraints ?? null,
        isFeatured: p.isFeatured,
        sortOrder: p.sortOrder,
        primaryImage: primaryImageByProductId.get(pid) ?? null,
        pricing: buildPublicProductPricingSummary(
          p,
          pricingSnapshot.activeVersion,
          pricingSnapshot.rules
        ),
      }
    })

    return apiSuccess(data, {
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      headers: PUBLIC_CATALOGUE_CACHE_HEADERS,
    })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: false })
  }
}
