import { getInteriorCollections } from '@/lib/interior/collections'
import {
  apiSuccess,
  handleInteriorApiError,
  PUBLIC_CATALOGUE_CACHE_HEADERS,
} from '@/lib/interior/api/responses'

export async function GET() {
  try {
    const cols = await getInteriorCollections()
    const packageDocs = await cols.packages
      .find({ deletedAt: null, isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .toArray()

    if (packageDocs.length === 0) {
      return apiSuccess([], { meta: { total: 0 }, headers: PUBLIC_CATALOGUE_CACHE_HEADERS })
    }

    const packageIds = packageDocs.map((p) => p._id)
    const inclusions = await cols.packageInclusions
      .find({ packageId: { $in: packageIds }, deletedAt: null })
      .sort({ sortOrder: 1 })
      .toArray()

    const productIds = Array.from(new Set(inclusions.map((inc) => inc.productId.toString())))
    const products =
      productIds.length > 0
        ? await cols.products
            .find({
              _id: { $in: inclusions.map((inc) => inc.productId) },
              deletedAt: null,
              isPublished: true,
            })
            .toArray()
        : []

    const productById = new Map(products.map((p) => [p._id.toString(), p]))

    const data = packageDocs.map((pkg) => {
      const pkgInclusions = inclusions
        .filter((inc) => inc.packageId.toString() === pkg._id.toString())
        .map((inc) => {
          const product = productById.get(inc.productId.toString())
          if (!product) return null
          return {
            id: inc._id.toString(),
            productId: product._id.toString(),
            productName: product.name,
            productSlug: product.slug,
            pricingMethod: product.pricingMethod,
            quantity: inc.quantity,
            notes: inc.notes ?? null,
          }
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)

      return {
        id: pkg._id.toString(),
        name: pkg.name,
        slug: pkg.slug,
        description: pkg.description,
        image: pkg.image ?? null,
        sortOrder: pkg.sortOrder,
        inclusions: pkgInclusions,
      }
    })

    return apiSuccess(data, { meta: { total: data.length }, headers: PUBLIC_CATALOGUE_CACHE_HEADERS })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: false })
  }
}
