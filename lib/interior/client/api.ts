import type {
  AdminAuditLogDto,
  AdminFinishDto,
  AdminMaterialDto,
  AdminPackageDto,
  AdminPricingRuleDto,
  AdminPricingVersionDto,
  AdminProductDto,
  AdminRoomCategoryDto,
  ApiMeta,
  ClientCustomerProject,
  ProjectBundleResponse,
  ProjectEstimateResult,
  PublicProductDetail,
  PublicProductSummary,
  PublicRoomCategory,
  QuotationRecordDto,
  QuotationSubmissionResponse,
} from './types'

export class InteriorClientError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, unknown>

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'InteriorClientError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface EnvelopeSuccess<T> {
  success: true
  data: T
  meta?: ApiMeta
}

interface EnvelopeFailure {
  success: false
  error?: {
    code?: string
    message?: string
    details?: Record<string, unknown>
  }
}

async function requestJson<T>(
  url: string,
  init: RequestInit = {}
): Promise<{ data: T; meta?: ApiMeta }> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  })

  let payload: EnvelopeSuccess<T> | EnvelopeFailure | null = null
  try {
    payload = (await response.json()) as EnvelopeSuccess<T> | EnvelopeFailure
  } catch {
    payload = null
  }

  if (!response.ok || !payload || payload.success !== true) {
    const errObj = payload && payload.success === false ? payload.error : undefined
    throw new InteriorClientError(
      response.status,
      errObj?.code || `HTTP_${response.status}`,
      errObj?.message || 'Unable to complete the request. Please try again.',
      errObj?.details
    )
  }

  return { data: payload.data, meta: payload.meta }
}

// ---------------------------------------------------------------------------
// Customer-Facing Studio APIs (with 60s deduplicated in-memory TTL cache for read-only catalogue GETs)
// ---------------------------------------------------------------------------

const CATALOGUE_TTL_MS = 60_000
const catalogueValueCache = new Map<string, { value: unknown; expiresAt: number }>()
const catalogueInflight = new Map<string, Promise<unknown>>()

function cachedCatalogueGet<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now()
  const hit = catalogueValueCache.get(key)
  if (hit && hit.expiresAt > now) {
    return Promise.resolve(hit.value as T)
  }
  const pending = catalogueInflight.get(key)
  if (pending) {
    return pending as Promise<T>
  }
  const promise = fetcher()
    .then((value) => {
      catalogueValueCache.set(key, { value, expiresAt: Date.now() + CATALOGUE_TTL_MS })
      return value
    })
    .finally(() => {
      catalogueInflight.delete(key)
    })
  catalogueInflight.set(key, promise)
  return promise
}

export async function fetchPublicRooms(includeCounts = true): Promise<PublicRoomCategory[]> {
  const qs = includeCounts ? '?includeCounts=true' : ''
  return cachedCatalogueGet(`rooms:${includeCounts ? '1' : '0'}`, async () => {
    const { data } = await requestJson<PublicRoomCategory[]>(`/api/interior/rooms${qs}`)
    return data
  })
}

export async function fetchPublicProducts(params: {
  roomId?: string
  roomSlug?: string
  search?: string
  tier?: string
  featured?: boolean
  page?: number
  limit?: number
}): Promise<{ items: PublicProductSummary[]; meta?: ApiMeta }> {
  const sp = new URLSearchParams()
  if (params.roomId) sp.set('roomId', params.roomId)
  if (params.roomSlug) sp.set('roomSlug', params.roomSlug)
  if (params.search) sp.set('search', params.search)
  if (params.tier) sp.set('tier', params.tier)
  if (params.featured) sp.set('featured', 'true')
  if (params.page) sp.set('page', String(params.page))
  if (params.limit) sp.set('limit', String(params.limit))
  const qs = sp.toString() ? `?${sp.toString()}` : ''
  return cachedCatalogueGet(`products:${qs}`, async () => {
    const { data, meta } = await requestJson<PublicProductSummary[]>(`/api/interior/products${qs}`)
    return { items: data, meta }
  })
}

export async function fetchPublicProductDetail(idOrSlug: string): Promise<PublicProductDetail> {
  return cachedCatalogueGet(`product:${idOrSlug}`, async () => {
    const { data } = await requestJson<PublicProductDetail>(
      `/api/interior/products/${encodeURIComponent(idOrSlug)}`
    )
    return data
  })
}

/** Silently warms the in-memory product detail cache on hover/focus so opening the drawer is instant. */
export function prefetchPublicProductDetail(idOrSlug: string): void {
  void fetchPublicProductDetail(idOrSlug).catch(() => {
    // Non-blocking prefetch
  })
}

export async function createGuestProjectApi(payload: {
  propertyDetails: {
    propertyType: string
    bhkConfig: string
    carpetAreaSqft: number
    city: string
    societyName?: string | null
  }
  initialRooms?: Array<{
    roomCategoryId: string
    customName?: string | null
    dimensions?: Record<string, number | null | undefined> | null
    sortOrder?: number
  }>
}): Promise<ProjectBundleResponse> {
  const { data } = await requestJson<ProjectBundleResponse>('/api/interior/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  return data
}

export async function fetchGuestProjectApi(projectId: string): Promise<ProjectBundleResponse> {
  const { data } = await requestJson<ProjectBundleResponse>(
    `/api/interior/projects/${encodeURIComponent(projectId)}`,
    { cache: 'no-store' }
  )
  return data
}

export async function patchGuestProjectApi(
  projectId: string,
  payload: Record<string, unknown>
): Promise<ProjectBundleResponse> {
  const { data } = await requestJson<ProjectBundleResponse>(
    `/api/interior/projects/${encodeURIComponent(projectId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
      cache: 'no-store',
    }
  )
  return data
}

export async function previewSingleProductEstimateApi(
  selection: {
    productId: string
    materialId?: string | null
    finishId?: string | null
    selectedOptionIds?: string[]
    dimensions?: Record<string, number | null | undefined> | null
    quantity?: number
  },
  signal?: AbortSignal
): Promise<ProjectEstimateResult> {
  const { data } = await requestJson<ProjectEstimateResult>('/api/interior/estimates', {
    method: 'POST',
    body: JSON.stringify({ mode: 'SINGLE_PRODUCT', selection }),
    signal,
    cache: 'no-store',
  })
  return data
}

export async function submitQuotationApi(payload: {
  projectId: string
  customerName: string
  phone: string
  email?: string | null
  preferredContactMethod: string
  notes?: string | null
}): Promise<QuotationSubmissionResponse> {
  const { data } = await requestJson<QuotationSubmissionResponse>('/api/interior/quotations', {
    method: 'POST',
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  return data
}

// ---------------------------------------------------------------------------
// Admin Interior APIs
// ---------------------------------------------------------------------------

export async function adminListRooms(): Promise<AdminRoomCategoryDto[]> {
  const { data } = await requestJson<AdminRoomCategoryDto[]>('/api/admin/interior/rooms', {
    cache: 'no-store',
  })
  return data
}

export async function adminCreateRoom(payload: Record<string, unknown>): Promise<AdminRoomCategoryDto> {
  const { data } = await requestJson<AdminRoomCategoryDto>('/api/admin/interior/rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data
}

export async function adminUpdateRoom(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminRoomCategoryDto> {
  const { data } = await requestJson<AdminRoomCategoryDto>(
    `/api/admin/interior/rooms/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminDeleteRoom(id: string): Promise<void> {
  await requestJson(`/api/admin/interior/rooms/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function adminListProducts(): Promise<AdminProductDto[]> {
  const { data } = await requestJson<AdminProductDto[]>('/api/admin/interior/products', {
    cache: 'no-store',
  })
  return data
}

export async function adminCreateProduct(payload: Record<string, unknown>): Promise<AdminProductDto> {
  const { data } = await requestJson<AdminProductDto>('/api/admin/interior/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data
}

export async function adminUpdateProduct(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminProductDto> {
  const { data } = await requestJson<AdminProductDto>(
    `/api/admin/interior/products/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminDeleteProduct(id: string): Promise<void> {
  await requestJson(`/api/admin/interior/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function adminAddProductImage(
  productId: string,
  payload: Record<string, unknown>
): Promise<{ id: string; secureUrl: string }> {
  const { data } = await requestJson<{ id: string; secureUrl: string }>(
    `/api/admin/interior/products/${encodeURIComponent(productId)}/images`,
    { method: 'POST', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminListMaterials(): Promise<AdminMaterialDto[]> {
  const { data } = await requestJson<AdminMaterialDto[]>('/api/admin/interior/materials', {
    cache: 'no-store',
  })
  return data
}

export async function adminCreateMaterial(
  payload: Record<string, unknown>
): Promise<AdminMaterialDto> {
  const { data } = await requestJson<AdminMaterialDto>('/api/admin/interior/materials', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data
}

export async function adminUpdateMaterial(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminMaterialDto> {
  const { data } = await requestJson<AdminMaterialDto>(
    `/api/admin/interior/materials/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminDeleteMaterial(id: string): Promise<void> {
  await requestJson(`/api/admin/interior/materials/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function adminListFinishes(): Promise<AdminFinishDto[]> {
  const { data } = await requestJson<AdminFinishDto[]>('/api/admin/interior/finishes', {
    cache: 'no-store',
  })
  return data
}

export async function adminCreateFinish(payload: Record<string, unknown>): Promise<AdminFinishDto> {
  const { data } = await requestJson<AdminFinishDto>('/api/admin/interior/finishes', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data
}

export async function adminUpdateFinish(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminFinishDto> {
  const { data } = await requestJson<AdminFinishDto>(
    `/api/admin/interior/finishes/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminDeleteFinish(id: string): Promise<void> {
  await requestJson(`/api/admin/interior/finishes/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function adminListPricingVersions(): Promise<AdminPricingVersionDto[]> {
  const { data } = await requestJson<AdminPricingVersionDto[]>(
    '/api/admin/interior/pricing-versions',
    { cache: 'no-store' }
  )
  return data
}

export async function adminCreatePricingVersion(
  payload: Record<string, unknown>
): Promise<AdminPricingVersionDto> {
  const { data } = await requestJson<AdminPricingVersionDto>(
    '/api/admin/interior/pricing-versions',
    { method: 'POST', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminUpdatePricingVersion(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminPricingVersionDto> {
  const { data } = await requestJson<AdminPricingVersionDto>(
    `/api/admin/interior/pricing-versions/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminPublishPricingVersion(id: string): Promise<AdminPricingVersionDto> {
  const { data } = await requestJson<AdminPricingVersionDto>(
    `/api/admin/interior/pricing-versions/${encodeURIComponent(id)}/publish`,
    { method: 'POST' }
  )
  return data
}

export async function adminListPricingRules(
  pricingVersionId: string
): Promise<AdminPricingRuleDto[]> {
  const { data } = await requestJson<AdminPricingRuleDto[]>(
    `/api/admin/interior/pricing-rules?pricingVersionId=${encodeURIComponent(pricingVersionId)}`,
    { cache: 'no-store' }
  )
  return data
}

export async function adminCreatePricingRule(
  payload: Record<string, unknown>
): Promise<AdminPricingRuleDto> {
  const { data } = await requestJson<AdminPricingRuleDto>('/api/admin/interior/pricing-rules', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data
}

export async function adminUpdatePricingRule(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminPricingRuleDto> {
  const { data } = await requestJson<AdminPricingRuleDto>(
    `/api/admin/interior/pricing-rules/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminDeletePricingRule(id: string): Promise<void> {
  await requestJson(`/api/admin/interior/pricing-rules/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function adminListPackages(): Promise<AdminPackageDto[]> {
  const { data } = await requestJson<AdminPackageDto[]>('/api/admin/interior/packages', {
    cache: 'no-store',
  })
  return data
}

export async function adminCreatePackage(payload: Record<string, unknown>): Promise<AdminPackageDto> {
  const { data } = await requestJson<AdminPackageDto>('/api/admin/interior/packages', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data
}

export async function adminUpdatePackage(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminPackageDto> {
  const { data } = await requestJson<AdminPackageDto>(
    `/api/admin/interior/packages/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  )
  return data
}

export async function adminDeletePackage(id: string): Promise<void> {
  await requestJson(`/api/admin/interior/packages/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function adminListProjects(params: {
  status?: string
  page?: number
  limit?: number
} = {}): Promise<{ items: ClientCustomerProject[]; meta?: ApiMeta }> {
  const sp = new URLSearchParams()
  if (params.status) sp.set('status', params.status)
  if (params.page) sp.set('page', String(params.page))
  if (params.limit) sp.set('limit', String(params.limit))
  const qs = sp.toString() ? `?${sp.toString()}` : ''
  const { data, meta } = await requestJson<ClientCustomerProject[]>(
    `/api/admin/interior/projects${qs}`,
    { cache: 'no-store' }
  )
  return { items: data, meta }
}

export async function adminGetProjectDetail(
  id: string
): Promise<ProjectBundleResponse & { quotation: QuotationRecordDto | null }> {
  const { data } = await requestJson<
    ProjectBundleResponse & { quotation: QuotationRecordDto | null }
  >(`/api/admin/interior/projects/${encodeURIComponent(id)}`, { cache: 'no-store' })
  return data
}

export async function adminListEnquiries(params: {
  status?: string
  limit?: number
} = {}): Promise<QuotationRecordDto[]> {
  const sp = new URLSearchParams()
  if (params.status) sp.set('status', params.status)
  if (params.limit) sp.set('limit', String(params.limit))
  const qs = sp.toString() ? `?${sp.toString()}` : ''
  const { data } = await requestJson<QuotationRecordDto[]>(
    `/api/admin/interior/enquiries${qs}`,
    { cache: 'no-store' }
  )
  return data
}

export async function adminUpdateEnquiryStatus(
  id: string,
  status: string
): Promise<QuotationRecordDto> {
  const { data } = await requestJson<QuotationRecordDto>(
    `/api/admin/interior/enquiries/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify({ status }) }
  )
  return data
}

export async function adminListAuditLogs(params: {
  entityType?: string
  action?: string
  page?: number
  limit?: number
} = {}): Promise<{ items: AdminAuditLogDto[]; meta?: ApiMeta }> {
  const sp = new URLSearchParams()
  if (params.entityType) sp.set('entityType', params.entityType)
  if (params.action) sp.set('action', params.action)
  if (params.page) sp.set('page', String(params.page))
  if (params.limit) sp.set('limit', String(params.limit))
  const qs = sp.toString() ? `?${sp.toString()}` : ''
  const { data, meta } = await requestJson<AdminAuditLogDto[]>(
    `/api/admin/interior/audit-logs${qs}`,
    { cache: 'no-store' }
  )
  return { items: data, meta }
}

/**
 * Uploads a catalogue image via the existing secured admin upload endpoint.
 */
export async function adminUploadCatalogueImage(
  file: File,
  folder = 'catalog'
): Promise<{ url: string; publicId: string }> {
  const form = new FormData()
  form.append('file', file)
  form.append('folder', folder)

  const res = await fetch('/api/upload', {
    method: 'POST',
    credentials: 'same-origin',
    body: form,
  })
  const payload = (await res.json().catch(() => null)) as
    | { url?: string; public_id?: string; publicId?: string; error?: string }
    | null

  if (!res.ok || !payload?.url) {
    throw new InteriorClientError(
      res.status,
      'UPLOAD_FAILED',
      payload?.error || 'Image upload failed.'
    )
  }

  return {
    url: payload.url,
    publicId: payload.publicId || payload.public_id || payload.url,
  }
}
