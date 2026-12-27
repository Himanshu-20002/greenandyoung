import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { getInteriorCollections, parseObjectId } from '@/lib/interior/collections'
import {
  createCustomerProject,
  createProjectRoom,
} from '@/lib/interior/repositories/projects'
import {
  mongoObjectIdSchema,
  propertyDetailsSchema,
  roomDimensionsSchema,
  sortOrderSchema,
} from '@/lib/interior/schemas'
import { attachGuestProjectCookie } from '@/lib/interior/api/guest-auth'
import { computeProjectEstimateById } from '@/lib/interior/api/estimate-service'
import {
  apiSuccess,
  handleInteriorApiError,
  InteriorApiError,
  parseJsonBody,
} from '@/lib/interior/api/responses'

const createProjectPayloadSchema = z
  .object({
    propertyDetails: propertyDetailsSchema,
    initialRooms: z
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
      .optional()
      .default([]),
  })
  .strict()

export async function POST(request: NextRequest) {
  try {
    const rawBody = await parseJsonBody(request)
    const parsed = createProjectPayloadSchema.parse(rawBody)

    // Validate all initial room categories exist and are active
    if (parsed.initialRooms.length > 0) {
      const cols = await getInteriorCollections()
      const uniqueRoomIds = Array.from(
        new Set(parsed.initialRooms.map((r) => r.roomCategoryId))
      ).map((id) => parseObjectId(id, 'roomCategoryId'))

      const activeRooms = await cols.roomCategories
        .find({ _id: { $in: uniqueRoomIds }, deletedAt: null, isActive: true })
        .toArray()

      if (activeRooms.length !== uniqueRoomIds.length) {
        throw new InteriorApiError(
          400,
          'INVALID_ROOM_CATEGORY',
          'One or more selected room categories are unavailable.'
        )
      }
    }

    const { project, rawGuestToken } = await createCustomerProject({
      ownerType: 'GUEST',
      userId: null,
      propertyDetails: parsed.propertyDetails,
    })

    if (!rawGuestToken) {
      throw new InteriorApiError(500, 'TOKEN_GENERATION_FAILED', 'Unable to initialise guest session.')
    }

    const createdRooms = []
    for (let i = 0; i < parsed.initialRooms.length; i++) {
      const r = parsed.initialRooms[i]
      const room = await createProjectRoom({
        projectId: project.id,
        roomCategoryId: r.roomCategoryId,
        customName: r.customName ?? null,
        dimensions: r.dimensions ?? null,
        sortOrder: r.sortOrder ?? i,
      })
      createdRooms.push(room)
    }

    const estimate = await computeProjectEstimateById(project.id)

    const response = apiSuccess(
      {
        project,
        rooms: createdRooms,
        selections: [],
        estimate,
      },
      { status: 201, noStore: true }
    )

    // Raw guest token is ONLY set in an HttpOnly cookie — never in JSON body
    attachGuestProjectCookie(response, rawGuestToken)
    return response
  } catch (error) {
    return handleInteriorApiError(error, { noStore: true })
  }
}
