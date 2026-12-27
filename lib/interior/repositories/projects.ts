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
import { MONEY_CURRENCY } from '../constants'
import {
  createCustomerProjectSchema,
  createProjectRoomSchema,
  createProjectSelectionSchema,
  updateCustomerProjectSchema,
  updateProjectRoomSchema,
  updateProjectSelectionSchema,
  type CreateCustomerProjectInput,
  type CreateProjectRoomInput,
  type CreateProjectSelectionInput,
  type UpdateCustomerProjectInput,
  type UpdateProjectRoomInput,
  type UpdateProjectSelectionInput,
} from '../schemas'
import {
  generateGuestProjectToken,
  generateProjectCode,
  hashGuestProjectToken,
} from '../security/guest-project-token'
import type {
  CustomerProjectDoc,
  ProjectRoomDoc,
  ProjectSelectionDoc,
  PublicCustomerProjectRecord,
} from '../types'

export type ProjectRoomRecord = Omit<ProjectRoomDoc, '_id'> & { id: string }
export type ProjectSelectionRecord = Omit<ProjectSelectionDoc, '_id'> & { id: string }

/** Explicit projection ensuring guestTokenHash is NEVER returned by normal project reads */
const PROJECT_PUBLIC_PROJECTION = { guestTokenHash: 0 } as const

function stripSensitiveProjectFields(doc: CustomerProjectDoc): PublicCustomerProjectRecord {
  const normalized = normalizeDoc(doc)
  if (normalized && 'guestTokenHash' in normalized) {
    delete normalized.guestTokenHash
  }
  return normalized
}

export async function createCustomerProject(
  input: CreateCustomerProjectInput,
  dbOverride?: Db
): Promise<{ project: PublicCustomerProjectRecord; rawGuestToken: string | null }> {
  const validated = createCustomerProjectSchema.parse(input)
  const { customerProjects } = await getInteriorCollections(dbOverride)
  const now = new Date()

  let rawGuestToken: string | null = null
  let guestTokenHash: string | null = null

  if (validated.ownerType === 'GUEST') {
    rawGuestToken = generateGuestProjectToken()
    guestTokenHash = hashGuestProjectToken(rawGuestToken)
  }

  const doc: CustomerProjectDoc = {
    _id: new ObjectId(),
    projectCode: generateProjectCode(),
    ownerType: validated.ownerType,
    userId: parseOptionalObjectId(validated.userId, 'userId'),
    guestTokenHash,
    status: 'DRAFT',
    propertyDetails: validated.propertyDetails,
    currency: MONEY_CURRENCY,
    lastActivityAt: now,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  try {
    await customerProjects.insertOne(doc)
    return {
      project: stripSensitiveProjectFields(doc),
      rawGuestToken,
    }
  } catch (error) {
    rethrowMongoError(error, 'Failed to create customer project.')
  }
}

export async function getCustomerProjectById(
  id: string,
  dbOverride?: Db
): Promise<PublicCustomerProjectRecord | null> {
  const _id = parseObjectId(id, 'projectId')
  const { customerProjects } = await getInteriorCollections(dbOverride)
  const doc = await customerProjects.findOne(
    { _id, deletedAt: null },
    { projection: PROJECT_PUBLIC_PROJECTION }
  )
  return normalizeDoc(doc)
}

export async function getCustomerProjectAuthRecord(
  id: string,
  dbOverride?: Db
): Promise<{ id: string; ownerType: CustomerProjectDoc['ownerType']; userId?: ObjectId | null; guestTokenHash?: string | null } | null> {
  const _id = parseObjectId(id, 'projectId')
  const { customerProjects } = await getInteriorCollections(dbOverride)
  const doc = await customerProjects.findOne(
    { _id, deletedAt: null },
    { projection: { ownerType: 1, userId: 1, guestTokenHash: 1 } }
  )
  return normalizeDoc(doc)
}

export async function listCustomerProjects(
  options: { status?: CustomerProjectDoc['status']; limit?: number; skip?: number } = {},
  dbOverride?: Db
): Promise<{ items: PublicCustomerProjectRecord[]; total: number }> {
  const { customerProjects } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { deletedAt: null }
  if (options.status) filter.status = options.status

  const limit = Math.min(Math.max(1, options.limit ?? 20), 100)
  const skip = Math.max(0, options.skip ?? 0)

  const [docs, total] = await Promise.all([
    customerProjects
      .find(filter, { projection: PROJECT_PUBLIC_PROJECTION })
      .sort({ lastActivityAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    customerProjects.countDocuments(filter),
  ])

  return { items: normalizeDocs(docs), total }
}

/**
 * Atomic conditional state transition for quotation submission.
 * Returns the locked project if transitioned from DRAFT/ESTIMATED -> QUOTATION_SUBMITTED,
 * or null if the project was already locked/submitted (enabling idempotent duplicate handling).
 */
export async function lockProjectForQuotation(
  id: string,
  dbOverride?: Db
): Promise<PublicCustomerProjectRecord | null> {
  const _id = parseObjectId(id, 'projectId')
  const { customerProjects } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const updated = await customerProjects.findOneAndUpdate(
    { _id, deletedAt: null, status: { $in: ['DRAFT', 'ESTIMATED'] } },
    { $set: { status: 'QUOTATION_SUBMITTED', updatedAt: now, lastActivityAt: now } },
    { returnDocument: 'after', projection: PROJECT_PUBLIC_PROJECTION }
  )
  return normalizeDoc(updated)
}

export async function softDeleteProjectRoom(
  projectId: string,
  roomId: string,
  dbOverride?: Db
): Promise<boolean> {
  const pid = parseObjectId(projectId, 'projectId')
  const rid = parseObjectId(roomId, 'projectRoomId')
  const { projectRooms, projectSelections } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const res = await projectRooms.updateOne(
    { _id: rid, projectId: pid, deletedAt: null },
    { $set: { deletedAt: now, updatedAt: now } }
  )
  if (res.modifiedCount > 0) {
    await projectSelections.updateMany(
      { projectId: pid, projectRoomId: rid, deletedAt: null },
      { $set: { deletedAt: now, updatedAt: now } }
    )
    return true
  }
  return false
}

export async function softDeleteProjectSelection(
  projectId: string,
  selectionId: string,
  dbOverride?: Db
): Promise<boolean> {
  const pid = parseObjectId(projectId, 'projectId')
  const sid = parseObjectId(selectionId, 'projectSelectionId')
  const { projectSelections } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const res = await projectSelections.updateOne(
    { _id: sid, projectId: pid, deletedAt: null },
    { $set: { deletedAt: now, updatedAt: now } }
  )
  return res.modifiedCount > 0
}

export async function updateCustomerProject(
  id: string,
  input: UpdateCustomerProjectInput,
  dbOverride?: Db
): Promise<PublicCustomerProjectRecord> {
  const _id = parseObjectId(id, 'projectId')
  const validated = updateCustomerProjectSchema.parse(input)
  const { customerProjects } = await getInteriorCollections(dbOverride)

  const now = new Date()
  const updateSet: Record<string, unknown> = {
    updatedAt: now,
    lastActivityAt: now,
  }
  if (validated.status !== undefined) updateSet.status = validated.status
  if (validated.propertyDetails) {
    for (const [key, val] of Object.entries(validated.propertyDetails)) {
      if (val !== undefined) {
        updateSet[`propertyDetails.${key}`] = val
      }
    }
  }

  const updated = await customerProjects.findOneAndUpdate(
    { _id, deletedAt: null },
    { $set: updateSet },
    { returnDocument: 'after', projection: PROJECT_PUBLIC_PROJECTION }
  )
  if (!updated) {
    throw new InteriorDataError('NOT_FOUND', 'Customer project not found.')
  }
  return normalizeDoc(updated)
}

// Project Rooms
export async function listProjectRooms(
  projectId: string,
  dbOverride?: Db
): Promise<ProjectRoomRecord[]> {
  const pid = parseObjectId(projectId, 'projectId')
  const { projectRooms } = await getInteriorCollections(dbOverride)
  const docs = await projectRooms
    .find({ projectId: pid, deletedAt: null })
    .sort({ sortOrder: 1, createdAt: 1 })
    .toArray()
  return normalizeDocs(docs)
}

export async function createProjectRoom(
  input: CreateProjectRoomInput,
  dbOverride?: Db
): Promise<ProjectRoomRecord> {
  const validated = createProjectRoomSchema.parse(input)
  const { projectRooms } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: ProjectRoomDoc = {
    _id: new ObjectId(),
    projectId: parseObjectId(validated.projectId, 'projectId'),
    roomCategoryId: parseObjectId(validated.roomCategoryId, 'roomCategoryId'),
    customName: validated.customName ?? null,
    dimensions: validated.dimensions ?? null,
    sortOrder: validated.sortOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await projectRooms.insertOne(doc)
  return normalizeDoc(doc)
}

export async function updateProjectRoom(
  id: string,
  input: UpdateProjectRoomInput,
  dbOverride?: Db
): Promise<ProjectRoomRecord> {
  const _id = parseObjectId(id, 'projectRoomId')
  const validated = updateProjectRoomSchema.parse(input)
  const { projectRooms } = await getInteriorCollections(dbOverride)

  const updated = await projectRooms.findOneAndUpdate(
    { _id, deletedAt: null },
    { $set: { ...validated, updatedAt: new Date() } },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('NOT_FOUND', 'Project room not found.')
  }
  return normalizeDoc(updated)
}

// Project Selections
export async function listProjectSelections(
  projectId: string,
  projectRoomId?: string,
  dbOverride?: Db
): Promise<ProjectSelectionRecord[]> {
  const pid = parseObjectId(projectId, 'projectId')
  const { projectSelections } = await getInteriorCollections(dbOverride)
  const filter: Record<string, unknown> = { projectId: pid, deletedAt: null }
  if (projectRoomId) {
    filter.projectRoomId = parseObjectId(projectRoomId, 'projectRoomId')
  }
  const docs = await projectSelections.find(filter).sort({ createdAt: 1 }).toArray()
  return normalizeDocs(docs)
}

export async function createProjectSelection(
  input: CreateProjectSelectionInput,
  dbOverride?: Db
): Promise<ProjectSelectionRecord> {
  const validated = createProjectSelectionSchema.parse(input)
  const { projectSelections } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: ProjectSelectionDoc = {
    _id: new ObjectId(),
    projectId: parseObjectId(validated.projectId, 'projectId'),
    projectRoomId: parseObjectId(validated.projectRoomId, 'projectRoomId'),
    productId: parseObjectId(validated.productId, 'productId'),
    materialId: parseOptionalObjectId(validated.materialId, 'materialId'),
    finishId: parseOptionalObjectId(validated.finishId, 'finishId'),
    selectedColour: validated.selectedColour ?? null,
    selectedOptionIds: parseObjectIdArray(validated.selectedOptionIds, 'selectedOptionIds'),
    dimensions: validated.dimensions ?? null,
    quantity: validated.quantity,
    notes: validated.notes ?? null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await projectSelections.insertOne(doc)
  return normalizeDoc(doc)
}

export async function updateProjectSelection(
  id: string,
  input: UpdateProjectSelectionInput,
  dbOverride?: Db
): Promise<ProjectSelectionRecord> {
  const _id = parseObjectId(id, 'projectSelectionId')
  const validated = updateProjectSelectionSchema.parse(input)
  const { projectSelections } = await getInteriorCollections(dbOverride)

  const updateSet: Record<string, unknown> = { updatedAt: new Date() }
  if (validated.materialId !== undefined) {
    updateSet.materialId = parseOptionalObjectId(validated.materialId, 'materialId')
  }
  if (validated.finishId !== undefined) {
    updateSet.finishId = parseOptionalObjectId(validated.finishId, 'finishId')
  }
  if (validated.selectedColour !== undefined) updateSet.selectedColour = validated.selectedColour
  if (validated.selectedOptionIds !== undefined) {
    updateSet.selectedOptionIds = parseObjectIdArray(validated.selectedOptionIds, 'selectedOptionIds')
  }
  if (validated.dimensions !== undefined) updateSet.dimensions = validated.dimensions
  if (validated.quantity !== undefined) updateSet.quantity = validated.quantity
  if (validated.notes !== undefined) updateSet.notes = validated.notes

  const updated = await projectSelections.findOneAndUpdate(
    { _id, deletedAt: null },
    { $set: updateSet },
    { returnDocument: 'after' }
  )
  if (!updated) {
    throw new InteriorDataError('NOT_FOUND', 'Project selection not found.')
  }
  return normalizeDoc(updated)
}
