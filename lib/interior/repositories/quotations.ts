import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  InteriorDataError,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
} from '../collections'
import {
  createQuotationRequestSchema,
  updateQuotationStatusSchema,
  type CreateQuotationRequestInput,
  type UpdateQuotationStatusInput,
} from '../schemas'
import type { QuotationRequestDoc } from '../types'

export type QuotationRequestRecord = Omit<QuotationRequestDoc, '_id'> & { id: string }

export async function createQuotationRequest(
  input: CreateQuotationRequestInput,
  frozenEstimateSnapshot: Record<string, unknown> | null = null,
  dbOverride?: Db
): Promise<QuotationRequestRecord> {
  const validated = createQuotationRequestSchema.parse(input)
  const { quotationRequests } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: QuotationRequestDoc = {
    _id: new ObjectId(),
    projectId: parseObjectId(validated.projectId, 'projectId'),
    customerName: validated.customerName,
    phone: validated.phone,
    email: validated.email && validated.email.length > 0 ? validated.email : null,
    preferredContactMethod: validated.preferredContactMethod,
    notes: validated.notes ?? null,
    status: 'NEW',
    frozenEstimateSnapshot,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await quotationRequests.insertOne(doc)
  return normalizeDoc(doc)
}

export async function getQuotationRequestById(
  id: string,
  dbOverride?: Db
): Promise<QuotationRequestRecord | null> {
  const _id = parseObjectId(id, 'quotationId')
  const { quotationRequests } = await getInteriorCollections(dbOverride)
  const doc = await quotationRequests.findOne({ _id, deletedAt: null })
  return normalizeDoc(doc)
}

export async function getQuotationRequestByProjectId(
  projectId: string,
  dbOverride?: Db
): Promise<QuotationRequestRecord | null> {
  const pid = parseObjectId(projectId, 'projectId')
  const { quotationRequests } = await getInteriorCollections(dbOverride)
  const doc = await quotationRequests.findOne(
    { projectId: pid, deletedAt: null },
    { sort: { createdAt: -1 } }
  )
  return normalizeDoc(doc)
}

export async function listQuotationRequests(
  options: { projectId?: string; status?: QuotationRequestDoc['status']; limit?: number } = {},
  dbOverride?: Db
): Promise<QuotationRequestRecord[]> {
  const { quotationRequests } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.projectId) {
    filter.projectId = parseObjectId(options.projectId, 'projectId')
  }
  if (options.status) filter.status = options.status

  const limit = Math.min(Math.max(1, options.limit ?? 50), 200)
  const docs = await quotationRequests
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  return normalizeDocs(docs)
}

export async function updateQuotationStatus(
  id: string,
  input: UpdateQuotationStatusInput,
  dbOverride?: Db
): Promise<QuotationRequestRecord> {
  const _id = parseObjectId(id, 'quotationId')
  const validated = updateQuotationStatusSchema.parse(input)
  const { quotationRequests } = await getInteriorCollections(dbOverride)

  const updated = await quotationRequests.findOneAndUpdate(
    { _id, deletedAt: null },
    { $set: { status: validated.status, updatedAt: new Date() } },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('NOT_FOUND', 'Quotation request not found.')
  }
  return normalizeDoc(updated)
}
