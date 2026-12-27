import type { NextRequest } from 'next/server'
import { getInteriorCollections } from '@/lib/interior/collections'
import { listRoomCategories } from '@/lib/interior/repositories/room-categories'
import {
  apiSuccess,
  handleInteriorApiError,
  PUBLIC_CATALOGUE_CACHE_HEADERS,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    const includeCounts = request.nextUrl.searchParams.get('includeCounts') === 'true'
    const rooms = await listRoomCategories({ activeOnly: true })

    let countByRoomId: Map<string, number> | null = null
    if (includeCounts && rooms.length > 0) {
      const { products } = await getInteriorCollections()
      const agg = await products
        .aggregate<{ _id: { toString(): string }; count: number }>([
          { $match: { deletedAt: null, isPublished: true } },
          { $group: { _id: '$roomCategoryId', count: { $sum: 1 } } },
        ])
        .toArray()

      countByRoomId = new Map(agg.map((row) => [row._id.toString(), row.count]))
    }

    const data = rooms.map((room) => ({
      id: room.id,
      name: room.name,
      slug: room.slug,
      description: room.description,
      image: room.image ?? null,
      defaultDimensionUnit: room.defaultDimensionUnit,
      sortOrder: room.sortOrder,
      ...(includeCounts ? { publishedProductCount: countByRoomId?.get(room.id) ?? 0 } : {}),
    }))

    return apiSuccess(data, {
      meta: { total: data.length },
      headers: PUBLIC_CATALOGUE_CACHE_HEADERS,
    })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: false })
  }
}
