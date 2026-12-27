import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { SALES_ROLES } from '@/lib/admin-auth'
import { getInteriorCollections, parseObjectId } from '@/lib/interior/collections'
import { validateSelectionDimensions } from '@/lib/interior/pricing-engine'
import {
  createProjectRoom,
  createProjectSelection,
  listProjectRooms,
  listProjectSelections,
  softDeleteProjectRoom,
  softDeleteProjectSelection,
  updateCustomerProject,
  updateProjectRoom,
  updateProjectSelection,
} from '@/lib/interior/repositories/projects'
import {
  colourSwatchSchema,
  mongoObjectIdSchema,
  positiveQuantitySchema,
  propertyDetailsSchema,
  roomDimensionsSchema,
  sortOrderSchema,
} from '@/lib/interior/schemas'
import { computeProjectEstimateById } from '@/lib/interior/api/estimate-service'
import { requireProjectAccess } from '@/lib/interior/api/guest-auth'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

const patchProjectPayloadSchema = z
  .object({
    propertyDetails: propertyDetailsSchema.partial().strict().optional(),
    addRooms: z
      .array(
        z
          .object({
            roomCategoryId: mongoObjectIdSchema,
            customName: z.string().trim().min(1).max(80).optional().nullable(),
            dimensions: roomDimensionsSchema.optional().nullable(),
            sortOrder: sortOrderSchema.default(0),
          })
          .strict()
      )
      .max(25)
      .optional(),
    updateRooms: z
      .array(
        z
          .object({
            id: mongoObjectIdSchema,
            customName: z.string().trim().min(1).max(80).optional().nullable(),
            dimensions: roomDimensionsSchema.optional().nullable(),
            sortOrder: sortOrderSchema.optional(),
          })
          .strict()
      )
      .max(25)
      .optional(),
    removeRoomIds: z.array(mongoObjectIdSchema).max(25).optional(),
    addSelections: z
      .array(
        z
          .object({
            projectRoomId: mongoObjectIdSchema,
            productId: mongoObjectIdSchema,
            materialId: mongoObjectIdSchema.optional().nullable(),
            finishId: mongoObjectIdSchema.optional().nullable(),
            selectedColour: colourSwatchSchema.optional().nullable(),
            selectedOptionIds: z.array(mongoObjectIdSchema).max(20).optional().default([]),
            dimensions: roomDimensionsSchema.optional().nullable(),
            quantity: positiveQuantitySchema.optional().default(1),
            notes: z.string().trim().max(500).optional().nullable(),
          })
          .strict()
      )
      .max(50)
      .optional(),
    updateSelections: z
      .array(
        z
          .object({
            id: mongoObjectIdSchema,
            materialId: mongoObjectIdSchema.optional().nullable(),
            finishId: mongoObjectIdSchema.optional().nullable(),
            selectedColour: colourSwatchSchema.optional().nullable(),
            selectedOptionIds: z.array(mongoObjectIdSchema).max(20).optional(),
            dimensions: roomDimensionsSchema.optional().nullable(),
            quantity: positiveQuantitySchema.optional(),
            notes: z.string().trim().max(500).optional().nullable(),
          })
          .strict()
      )
      .max(50)
      .optional(),
    removeSelectionIds: z.array(mongoObjectIdSchema).max(50).optional(),
  })
  .strict()

async function validateSelectionAgainstCatalogue(params: {
  productId: string
  materialId?: string | null
  finishId?: string | null
  selectedOptionIds?: string[]
  dimensions?: z.infer<typeof roomDimensionsSchema> | null
}) {
  const cols = await getInteriorCollections()
  const product = await cols.products.findOne({
    _id: parseObjectId(params.productId, 'productId'),
    deletedAt: null,
    isPublished: true,
  })
  if (!product) {
    throw new InteriorApiError(400, 'INVALID_PRODUCT', 'Selected product is unavailable.')
  }

  validateSelectionDimensions(product, params.dimensions)

  const allowedMats = new Set(product.allowedMaterialIds.map((id) => id.toString()))
  if (params.materialId) {
    const mat = await cols.materials.findOne({
      _id: parseObjectId(params.materialId, 'materialId'),
      deletedAt: null,
      isActive: true,
    })
    if (!mat) {
      throw new InteriorApiError(400, 'INVALID_MATERIAL', 'Selected material is unavailable.')
    }
    if (allowedMats.size > 0 && !allowedMats.has(params.materialId)) {
      throw new InteriorApiError(
        400,
        'INVALID_MATERIAL',
        'Selected material is not allowed for this product.'
      )
    }
  }

  const allowedFins = new Set(product.allowedFinishIds.map((id) => id.toString()))
  if (params.finishId) {
    const fin = await cols.finishes.findOne({
      _id: parseObjectId(params.finishId, 'finishId'),
      deletedAt: null,
      isActive: true,
    })
    if (!fin) {
      throw new InteriorApiError(400, 'INVALID_FINISH', 'Selected finish is unavailable.')
    }
    if (allowedFins.size > 0 && !allowedFins.has(params.finishId)) {
      throw new InteriorApiError(
        400,
        'INVALID_FINISH',
        'Selected finish is not allowed for this product.'
      )
    }
    if (params.materialId && fin.compatibleMaterialIds.length > 0) {
      const compatible = fin.compatibleMaterialIds.some(
        (id) => id.toString() === params.materialId
      )
      if (!compatible) {
        throw new InteriorApiError(
          400,
          'INVALID_FINISH',
          'Selected finish is incompatible with the selected material.'
        )
      }
    }
  }

  if (params.selectedOptionIds && params.selectedOptionIds.length > 0) {
    const optionIds = params.selectedOptionIds.map((id, i) =>
      parseObjectId(id, `selectedOptionIds[${i}]`)
    )
    const options = await cols.productOptions
      .find({ _id: { $in: optionIds }, productId: product._id, deletedAt: null, isActive: true })
      .toArray()

    if (options.length !== new Set(params.selectedOptionIds).size) {
      throw new InteriorApiError(
        400,
        'INVALID_OPTION',
        'One or more selected options are invalid for this product.'
      )
    }
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const { project } = await requireProjectAccess(id, request, {
      allowAdminRoles: SALES_ROLES,
    })

    const [rooms, selections, estimate] = await Promise.all([
      listProjectRooms(project.id),
      listProjectSelections(project.id),
      computeProjectEstimateById(project.id),
    ])

    return apiSuccess(
      {
        project,
        rooms,
        selections,
        estimate,
      },
      { noStore: true }
    )
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const { project } = await requireProjectAccess(id, request)

    if (project.status === 'QUOTATION_SUBMITTED' || project.status === 'ARCHIVED') {
      throw new InteriorApiError(
        409,
        'PROJECT_LOCKED',
        'This project has already been submitted for quotation and can no longer be modified.'
      )
    }

    const rawBody = await parseJsonBody(request)
    const parsed = patchProjectPayloadSchema.parse(rawBody)
    const cols = await getInteriorCollections()

    // 1. Add rooms
    if (parsed.addRooms && parsed.addRooms.length > 0) {
      const catIds = Array.from(new Set(parsed.addRooms.map((r) => r.roomCategoryId))).map((cid) =>
        parseObjectId(cid, 'roomCategoryId')
      )
      const activeCats = await cols.roomCategories
        .find({ _id: { $in: catIds }, deletedAt: null, isActive: true })
        .toArray()
      if (activeCats.length !== catIds.length) {
        throw new InteriorApiError(
          400,
          'INVALID_ROOM_CATEGORY',
          'One or more selected room categories are unavailable.'
        )
      }

      for (const r of parsed.addRooms) {
        await createProjectRoom({
          projectId: project.id,
          roomCategoryId: r.roomCategoryId,
          customName: r.customName ?? null,
          dimensions: r.dimensions ?? null,
          sortOrder: r.sortOrder,
        })
      }
    }

    // 2. Update existing rooms (scoped to this project)
    if (parsed.updateRooms && parsed.updateRooms.length > 0) {
      const existingRooms = await listProjectRooms(project.id)
      const ownedRoomIds = new Set(existingRooms.map((r) => r.id))
      for (const r of parsed.updateRooms) {
        if (!ownedRoomIds.has(r.id)) {
          throw new InteriorApiError(404, 'NOT_FOUND', 'Project room not found in this project.')
        }
        await updateProjectRoom(r.id, {
          customName: r.customName,
          dimensions: r.dimensions,
          sortOrder: r.sortOrder,
        })
      }
    }

    // 3. Remove rooms
    if (parsed.removeRoomIds && parsed.removeRoomIds.length > 0) {
      for (const rid of parsed.removeRoomIds) {
        await softDeleteProjectRoom(project.id, rid)
      }
    }

    // Refresh owned room IDs before adding selections
    const currentRooms = await listProjectRooms(project.id)
    const ownedRoomIds = new Set(currentRooms.map((r) => r.id))

    // 4. Add selections
    if (parsed.addSelections && parsed.addSelections.length > 0) {
      for (const sel of parsed.addSelections) {
        if (!ownedRoomIds.has(sel.projectRoomId)) {
          throw new InteriorApiError(
            400,
            'INVALID_ROOM',
            'Selection references a room that does not belong to this project.'
          )
        }
        await validateSelectionAgainstCatalogue({
          productId: sel.productId,
          materialId: sel.materialId,
          finishId: sel.finishId,
          selectedOptionIds: sel.selectedOptionIds,
          dimensions: sel.dimensions,
        })
        await createProjectSelection({
          projectId: project.id,
          projectRoomId: sel.projectRoomId,
          productId: sel.productId,
          materialId: sel.materialId ?? null,
          finishId: sel.finishId ?? null,
          selectedColour: sel.selectedColour ?? null,
          selectedOptionIds: sel.selectedOptionIds ?? [],
          dimensions: sel.dimensions ?? null,
          quantity: sel.quantity ?? 1,
          notes: sel.notes ?? null,
        })
      }
    }

    // 5. Update selections (scoped to this project)
    if (parsed.updateSelections && parsed.updateSelections.length > 0) {
      const existingSelections = await listProjectSelections(project.id)
      const selectionById = new Map(existingSelections.map((s) => [s.id, s]))

      for (const sel of parsed.updateSelections) {
        const existing = selectionById.get(sel.id)
        if (!existing) {
          throw new InteriorApiError(
            404,
            'NOT_FOUND',
            'Project selection not found in this project.'
          )
        }
        await validateSelectionAgainstCatalogue({
          productId: existing.productId.toString(),
          materialId:
            sel.materialId !== undefined
              ? sel.materialId
              : existing.materialId?.toString() ?? null,
          finishId:
            sel.finishId !== undefined ? sel.finishId : existing.finishId?.toString() ?? null,
          selectedOptionIds:
            sel.selectedOptionIds !== undefined
              ? sel.selectedOptionIds
              : existing.selectedOptionIds.map((oid) => oid.toString()),
          dimensions: sel.dimensions !== undefined ? sel.dimensions : existing.dimensions,
        })
        await updateProjectSelection(sel.id, {
          materialId: sel.materialId,
          finishId: sel.finishId,
          selectedColour: sel.selectedColour,
          selectedOptionIds: sel.selectedOptionIds,
          dimensions: sel.dimensions,
          quantity: sel.quantity,
          notes: sel.notes,
        })
      }
    }

    // 6. Remove selections
    if (parsed.removeSelectionIds && parsed.removeSelectionIds.length > 0) {
      for (const sid of parsed.removeSelectionIds) {
        await softDeleteProjectSelection(project.id, sid)
      }
    }

    // 7. Recompute authoritative estimate & update project metadata
    const [rooms, selections, estimate] = await Promise.all([
      listProjectRooms(project.id),
      listProjectSelections(project.id),
      computeProjectEstimateById(project.id),
    ])

    const nextStatus = selections.length > 0 ? 'ESTIMATED' : 'DRAFT'
    const updatedProject = await updateCustomerProject(project.id, {
      ...(parsed.propertyDetails ? { propertyDetails: parsed.propertyDetails } : {}),
      status: nextStatus,
    })

    return apiSuccess(
      {
        project: updatedProject,
        rooms,
        selections,
        estimate,
      },
      { noStore: true }
    )
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
