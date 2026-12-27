import { ObjectId, type Db } from 'mongodb'
import {
  getInteriorCollections,
  normalizeDoc,
  normalizeDocs,
  parseObjectId,
} from '../collections'
import {
  createProjectAttachmentSchema,
  type CreateProjectAttachmentInput,
} from '../schemas'
import type { ProjectAttachmentDoc } from '../types'

export type ProjectAttachmentRecord = Omit<ProjectAttachmentDoc, '_id'> & { id: string }

/** Metadata-only persistence for ProjectAttachment (uploads belong to Milestone 4). */
export async function createProjectAttachment(
  input: CreateProjectAttachmentInput,
  dbOverride?: Db
): Promise<ProjectAttachmentRecord> {
  const validated = createProjectAttachmentSchema.parse(input)
  const { projectAttachments } = await getInteriorCollections(dbOverride)
  const now = new Date()

  const doc: ProjectAttachmentDoc = {
    _id: new ObjectId(),
    projectId: parseObjectId(validated.projectId, 'projectId'),
    cloudinaryPublicId: validated.cloudinaryPublicId,
    secureUrl: validated.secureUrl,
    resourceType: validated.resourceType,
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
    originalFilename: validated.originalFilename,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  }

  await projectAttachments.insertOne(doc)
  return normalizeDoc(doc)
}

export async function listProjectAttachments(
  projectId: string,
  dbOverride?: Db
): Promise<ProjectAttachmentRecord[]> {
  const pid = parseObjectId(projectId, 'projectId')
  const { projectAttachments } = await getInteriorCollections(dbOverride)
  const docs = await projectAttachments
    .find({ projectId: pid, deletedAt: null })
    .sort({ createdAt: -1 })
    .toArray()
  return normalizeDocs(docs)
}
