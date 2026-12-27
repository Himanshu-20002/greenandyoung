import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
} from '../collections'
import { createAuditLogSchema, type CreateAuditLogInput } from '../schemas'
import type { AuditLogDoc } from '../types'

export type AuditLogRecord = Omit<AuditLogDoc, '_id'> & { id: string }

const FORBIDDEN_AUDIT_KEY_PATTERN =
  /(password|secret|token|cookie|apikey|api_key|authorization|session)/i

function sanitizeAuditMetadata(metadata: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(metadata)) {
    if (FORBIDDEN_AUDIT_KEY_PATTERN.test(key)) {
      continue
    }
    clean[key] = value
  }
  return clean
}

/** Append-only audit log writer. Never logs passwords, tokens, cookies, or secrets. */
export async function appendAuditLog(
  input: CreateAuditLogInput,
  dbOverride?: Db
): Promise<AuditLogRecord> {
  const validated = createAuditLogSchema.parse(input)
  const { auditLogs } = await getInteriorCollections(dbOverride)

  const doc: AuditLogDoc = {
    _id: new ObjectId(),
    actorUserId: parseObjectId(validated.actorUserId, 'actorUserId'),
    actorRole: validated.actorRole,
    action: validated.action,
    entityType: validated.entityType,
    entityId: validated.entityId,
    metadata: sanitizeAuditMetadata(validated.metadata),
    createdAt: new Date(),
  }

  await auditLogs.insertOne(doc)
  return normalizeDoc(doc)
}

export async function listAuditLogs(
  options: {
    entityType?: AuditLogDoc['entityType']
    entityId?: string
    actorUserId?: string
    action?: string
    limit?: number
    skip?: number
  } = {},
  dbOverride?: Db
): Promise<{ items: AuditLogRecord[]; total: number }> {
  const { auditLogs } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = {}
  if (options.entityType) filter.entityType = options.entityType
  if (options.entityId) filter.entityId = options.entityId
  if (options.actorUserId) {
    filter.actorUserId = parseObjectId(options.actorUserId, 'actorUserId')
  }
  if (options.action) filter.action = options.action

  const limit = Math.min(Math.max(1, options.limit ?? 50), 200)
  const skip = Math.max(0, options.skip ?? 0)

  const [docs, total] = await Promise.all([
    auditLogs.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    auditLogs.countDocuments(filter),
  ])
  return { items: normalizeDocs(docs), total }
}

export async function listAuditLogsByEntity(
  entityId: string,
  limit = 50,
  dbOverride?: Db
): Promise<AuditLogRecord[]> {
  const { auditLogs } = await getInteriorCollections(dbOverride)
  const safeLimit = Math.min(Math.max(1, limit), 200)
  const docs = await auditLogs
    .find({ entityId })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .toArray()
  return normalizeDocs(docs)
}

export async function listAuditLogsByActor(
  actorUserId: string,
  limit = 50,
  dbOverride?: Db
): Promise<AuditLogRecord[]> {
  const aid = parseObjectId(actorUserId, 'actorUserId')
  const { auditLogs } = await getInteriorCollections(dbOverride)
  const safeLimit = Math.min(Math.max(1, limit), 200)
  const docs = await auditLogs
    .find({ actorUserId: aid })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .toArray()
  return normalizeDocs(docs)
}
