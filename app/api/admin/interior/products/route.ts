import type { NextRequest } from 'next/server'
import { CATALOGUE_ROLES, requireAdminRole } from '@/lib/admin-auth'
import { createProduct, listProducts } from '@/lib/interior/repositories/products'
import { createProductSchema } from '@/lib/interior/schemas'
import { recordAdminAudit } from '@/lib/interior/api/admin-audit'
import {
  apiSuccess,
  handleInteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

export async function GET(request: NextRequest) {
  try {
    await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const roomCategoryId = request.nextUrl.searchParams.get('roomCategoryId')?.trim() || undefined
    const products = await listProducts({
      roomCategoryId,
      publishedOnly: false,
    })
    return apiSuccess(products, { meta: { total: products.length }, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminRole(CATALOGUE_ROLES, request.headers)
    const rawBody = await parseJsonBody(request)
    const validated = createProductSchema.parse(rawBody)
    const created = await createProduct(validated)

    await recordAdminAudit(admin, {
      action: 'PRODUCT_CREATED',
      entityType: 'PRODUCT',
      entityId: created.id,
      metadata: { slug: created.slug, name: created.name, pricingMethod: created.pricingMethod },
    })

    return apiSuccess(created, { status: 201, noStore: true })
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
