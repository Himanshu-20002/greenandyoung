import { z } from 'zod'
import {
  ADJUSTMENT_TYPES,
  ATTACHMENT_RESOURCE_TYPES,
  AUDIT_ENTITY_TYPES,
  BHK_CONFIGS,
  CONTACT_METHODS,
  DIMENSION_UNITS,
  IMAGE_STORAGE_PROVIDERS,
  MATERIAL_CATEGORIES,
  MONEY_CURRENCY,
  OPTION_TYPES,
  PRICING_METHODS,
  PRICING_RULE_STATUSES,
  PRICING_VERSION_STATUSES,
  PRODUCT_TIERS,
  PROJECT_OWNER_TYPES,
  PROJECT_STATUSES,
  PROPERTY_TYPES,
  QUOTATION_STATUSES,
} from './constants'

// ---------------------------------------------------------------------------
// Core Primitives
// ---------------------------------------------------------------------------

/** Strict 24-hex MongoDB ObjectId string validator (replaces legacy UUID checks) */
export const mongoObjectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId format')

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')

export const sortOrderSchema = z.number().int().min(0).max(10_000)

export const positiveDimensionFtSchema = z.number().finite().positive().max(500)
export const positiveAreaSqftSchema = z.number().finite().positive().max(100_000)
export const positiveQuantitySchema = z.number().int().min(1).max(1_000)
export const nonNegativePaiseSchema = z.number().int().min(0).max(1_000_000_000_00)

/** Strictly allow-listed relative path for local static Interior Studio WebP assets */
export const localStaticImagePathRegex = /^\/images\/interior-studio\/[a-z0-9/-]+\.webp$/

export const imageUrlOrLocalStaticSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (val) => {
      if (localStaticImagePathRegex.test(val)) return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    'Must be a valid image URL or an allow-listed /images/interior-studio/*.webp static asset path'
  )

export const imageMetadataSchema = z
  .object({
    storageProvider: z.enum(IMAGE_STORAGE_PROVIDERS).default('CLOUDINARY'),
    cloudinaryPublicId: z.string().trim().min(1).max(255).optional().nullable(),
    staticAssetId: z.string().trim().min(1).max(64).optional().nullable(),
    secureUrl: imageUrlOrLocalStaticSchema,
    altText: z.string().trim().max(200).optional().nullable(),
  })
  .strict()
  .superRefine((val, ctx) => {
    const isLocalPath = localStaticImagePathRegex.test(val.secureUrl)
    if (val.storageProvider === 'LOCAL_STATIC') {
      if (!isLocalPath) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['secureUrl'],
          message: 'LOCAL_STATIC images must use an allow-listed /images/interior-studio/*.webp path.',
        })
      }
    } else if (!val.cloudinaryPublicId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cloudinaryPublicId'],
        message: 'cloudinaryPublicId is required when storageProvider is CLOUDINARY.',
      })
    }
  })

export const colourSwatchSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    hex: z
      .string()
      .trim()
      .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Invalid hex colour code'),
    swatchUrl: z.string().trim().url().max(500).optional().nullable(),
  })
  .strict()

export const dimensionConstraintsSchema = z
  .object({
    minLengthFt: positiveDimensionFtSchema.optional().nullable(),
    maxLengthFt: positiveDimensionFtSchema.optional().nullable(),
    minWidthFt: positiveDimensionFtSchema.optional().nullable(),
    maxWidthFt: positiveDimensionFtSchema.optional().nullable(),
    minHeightFt: positiveDimensionFtSchema.optional().nullable(),
    maxHeightFt: positiveDimensionFtSchema.optional().nullable(),
    minAreaSqft: positiveAreaSqftSchema.optional().nullable(),
    maxAreaSqft: positiveAreaSqftSchema.optional().nullable(),
  })
  .strict()

export const roomDimensionsSchema = z
  .object({
    lengthFt: positiveDimensionFtSchema.optional().nullable(),
    widthFt: positiveDimensionFtSchema.optional().nullable(),
    heightFt: positiveDimensionFtSchema.optional().nullable(),
    runningFt: positiveDimensionFtSchema.optional().nullable(),
    areaSqft: positiveAreaSqftSchema.optional().nullable(),
  })
  .strict()

export const propertyDetailsSchema = z
  .object({
    propertyType: z.enum(PROPERTY_TYPES),
    bhkConfig: z.enum(BHK_CONFIGS),
    carpetAreaSqft: positiveAreaSqftSchema,
    city: z.string().trim().min(2).max(100),
    societyName: z.string().trim().max(150).optional().nullable(),
  })
  .strict()

// ---------------------------------------------------------------------------
// 1. RoomCategory Schemas
// ---------------------------------------------------------------------------

export const createRoomCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    slug: slugSchema,
    description: z.string().trim().min(2).max(600),
    image: imageMetadataSchema.optional().nullable(),
    defaultDimensionUnit: z.enum(DIMENSION_UNITS).default('SQFT'),
    sortOrder: sortOrderSchema.default(0),
    isActive: z.boolean().default(true),
  })
  .strict()

export const updateRoomCategorySchema = createRoomCategorySchema.partial().strict()

// ---------------------------------------------------------------------------
// 2. Product & ProductImage Schemas
// ---------------------------------------------------------------------------

export const createProductSchema = z
  .object({
    roomCategoryId: mongoObjectIdSchema,
    name: z.string().trim().min(2).max(150),
    slug: slugSchema,
    sku: z.string().trim().min(2).max(64).optional().nullable(),
    tier: z.enum(PRODUCT_TIERS).optional().nullable(),
    description: z.string().trim().min(2).max(2000),
    pricingMethod: z.enum(PRICING_METHODS),
    allowedMaterialIds: z.array(mongoObjectIdSchema).max(50).default([]),
    allowedFinishIds: z.array(mongoObjectIdSchema).max(50).default([]),
    defaultMaterialId: mongoObjectIdSchema.optional().nullable(),
    defaultFinishId: mongoObjectIdSchema.optional().nullable(),
    dimensionConstraints: dimensionConstraintsSchema.optional().nullable(),
    isFeatured: z.boolean().default(false),
    isPublished: z.boolean().default(false),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

export const updateProductSchema = createProductSchema.partial().strict()

const productImageFieldsSchema = z
  .object({
    productId: mongoObjectIdSchema,
    storageProvider: z.enum(IMAGE_STORAGE_PROVIDERS).default('CLOUDINARY'),
    cloudinaryPublicId: z.string().trim().min(1).max(255).optional().nullable(),
    staticAssetId: z.string().trim().min(1).max(64).optional().nullable(),
    secureUrl: imageUrlOrLocalStaticSchema,
    altText: z.string().trim().min(1).max(200),
    materialId: mongoObjectIdSchema.optional().nullable(),
    finishId: mongoObjectIdSchema.optional().nullable(),
    isPrimary: z.boolean().default(false),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

export const createProductImageSchema = productImageFieldsSchema.superRefine((val, ctx) => {
  const isLocalPath = localStaticImagePathRegex.test(val.secureUrl)
  if (val.storageProvider === 'LOCAL_STATIC') {
    if (!isLocalPath) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['secureUrl'],
        message: 'LOCAL_STATIC images must use an allow-listed /images/interior-studio/*.webp path.',
      })
    }
  } else if (!val.cloudinaryPublicId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['cloudinaryPublicId'],
      message: 'cloudinaryPublicId is required when storageProvider is CLOUDINARY.',
    })
  }
})

export const updateProductImageSchema = productImageFieldsSchema
  .omit({ productId: true })
  .partial()
  .strict()

// ---------------------------------------------------------------------------
// 3. Material, Finish & ProductOption Schemas
// ---------------------------------------------------------------------------

export const createMaterialSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    slug: slugSchema,
    category: z.enum(MATERIAL_CATEGORIES),
    tier: z.enum(PRODUCT_TIERS).optional().nullable(),
    description: z.string().trim().min(2).max(600),
    image: imageMetadataSchema.optional().nullable(),
    isActive: z.boolean().default(true),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

export const updateMaterialSchema = createMaterialSchema.partial().strict()

export const createFinishSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    slug: slugSchema,
    description: z.string().trim().min(2).max(600),
    compatibleMaterialIds: z.array(mongoObjectIdSchema).max(50).default([]),
    colourPalette: z.array(colourSwatchSchema).max(40).default([]),
    image: imageMetadataSchema.optional().nullable(),
    isActive: z.boolean().default(true),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

export const updateFinishSchema = createFinishSchema.partial().strict()

export const createProductOptionSchema = z
  .object({
    productId: mongoObjectIdSchema,
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(400).optional().nullable(),
    optionType: z.enum(OPTION_TYPES),
    isRequired: z.boolean().default(false),
    isActive: z.boolean().default(true),
    sortOrder: sortOrderSchema.default(0),
    allowedMaterialIds: z.array(mongoObjectIdSchema).max(50).default([]),
    allowedFinishIds: z.array(mongoObjectIdSchema).max(50).default([]),
  })
  .strict()

export const updateProductOptionSchema = createProductOptionSchema
  .omit({ productId: true })
  .partial()
  .strict()

// ---------------------------------------------------------------------------
// 4. PricingVersion & PricingRule Schemas (Data shape only — no calculation logic)
// ---------------------------------------------------------------------------

export const pricingAdjustmentMetaSchema = z
  .object({
    type: z.enum(ADJUSTMENT_TYPES),
    value: z.number().finite().min(0).max(1_000_000_000_00),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.type === 'PERCENTAGE' && val.value > 500) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Percentage adjustment cannot exceed 500%.',
      })
    }
    if ((val.type === 'FLAT' || val.type === 'PER_UNIT') && !Number.isInteger(val.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Flat and per-unit adjustments must be integer paise.',
      })
    }
  })

export const createPricingVersionSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    versionNumber: z.number().int().min(1).max(100_000),
    status: z.enum(PRICING_VERSION_STATUSES).default('DRAFT'),
    effectiveFrom: z.coerce.date(),
    effectiveTo: z.coerce.date().optional().nullable(),
    createdBy: mongoObjectIdSchema,
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .strict()

export const createPricingRuleSchema = z
  .object({
    pricingVersionId: mongoObjectIdSchema,
    productId: mongoObjectIdSchema,
    pricingMethod: z.enum(PRICING_METHODS),
    ratePaise: nonNegativePaiseSchema.nullable(),
    minChargePaise: nonNegativePaiseSchema.optional().nullable(),
    currency: z.literal(MONEY_CURRENCY).default(MONEY_CURRENCY),
    unitLabel: z.string().trim().max(40).optional().nullable(),
    installationAdjustment: pricingAdjustmentMetaSchema.optional().nullable(),
    materialAdjustments: z.record(mongoObjectIdSchema, pricingAdjustmentMetaSchema).optional().nullable(),
    finishAdjustments: z.record(mongoObjectIdSchema, pricingAdjustmentMetaSchema).optional().nullable(),
    status: z.enum(PRICING_RULE_STATUSES).default('DRAFT'),
  })
  .strict()

export const updatePricingRuleSchema = createPricingRuleSchema
  .omit({ pricingVersionId: true, productId: true })
  .partial()
  .strict()

// ---------------------------------------------------------------------------
// 5. InteriorPackage & PackageInclusion Schemas
// ---------------------------------------------------------------------------

export const createInteriorPackageSchema = z
  .object({
    name: z.string().trim().min(2).max(140),
    slug: slugSchema,
    description: z.string().trim().min(2).max(1200),
    image: imageMetadataSchema.optional().nullable(),
    isActive: z.boolean().default(true),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

export const updateInteriorPackageSchema = createInteriorPackageSchema.partial().strict()

export const createPackageInclusionSchema = z
  .object({
    packageId: mongoObjectIdSchema,
    productId: mongoObjectIdSchema,
    quantity: positiveQuantitySchema.default(1),
    notes: z.string().trim().max(300).optional().nullable(),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

// ---------------------------------------------------------------------------
// 6. CustomerProject, ProjectRoom & ProjectSelection Schemas
//    STRICTLY reject any client-supplied price/rate/subtotal/total/token fields!
// ---------------------------------------------------------------------------

export const createCustomerProjectSchema = z
  .object({
    ownerType: z.enum(PROJECT_OWNER_TYPES).default('GUEST'),
    userId: mongoObjectIdSchema.optional().nullable(),
    propertyDetails: propertyDetailsSchema,
  })
  .strict()

export const updateCustomerProjectSchema = z
  .object({
    propertyDetails: propertyDetailsSchema.partial().strict().optional(),
    status: z.enum(PROJECT_STATUSES).optional(),
  })
  .strict()

export const createProjectRoomSchema = z
  .object({
    projectId: mongoObjectIdSchema,
    roomCategoryId: mongoObjectIdSchema,
    customName: z.string().trim().min(1).max(80).optional().nullable(),
    dimensions: roomDimensionsSchema.optional().nullable(),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict()

export const updateProjectRoomSchema = createProjectRoomSchema
  .omit({ projectId: true, roomCategoryId: true })
  .partial()
  .strict()

export const createProjectSelectionSchema = z
  .object({
    projectId: mongoObjectIdSchema,
    projectRoomId: mongoObjectIdSchema,
    productId: mongoObjectIdSchema,
    materialId: mongoObjectIdSchema.optional().nullable(),
    finishId: mongoObjectIdSchema.optional().nullable(),
    selectedColour: colourSwatchSchema.optional().nullable(),
    selectedOptionIds: z.array(mongoObjectIdSchema).max(20).default([]),
    dimensions: roomDimensionsSchema.optional().nullable(),
    quantity: positiveQuantitySchema.default(1),
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .strict()

export const updateProjectSelectionSchema = createProjectSelectionSchema
  .omit({ projectId: true, projectRoomId: true, productId: true })
  .partial()
  .strict()

// ---------------------------------------------------------------------------
// 7. QuotationRequest, ProjectAttachment & AuditLog Schemas
// ---------------------------------------------------------------------------

export const createQuotationRequestSchema = z
  .object({
    projectId: mongoObjectIdSchema,
    customerName: z.string().trim().min(2).max(100),
    phone: z
      .string()
      .trim()
      .min(8)
      .max(20)
      .regex(/^[+\d][\d\s\-()]{7,19}$/, 'Invalid phone number format'),
    email: z
      .union([z.string().trim().email().max(160), z.literal('')])
      .optional()
      .nullable(),
    preferredContactMethod: z.enum(CONTACT_METHODS).default('WHATSAPP'),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .strict()

export const updateQuotationStatusSchema = z
  .object({
    status: z.enum(QUOTATION_STATUSES),
  })
  .strict()

export const createProjectAttachmentSchema = z
  .object({
    projectId: mongoObjectIdSchema,
    cloudinaryPublicId: z.string().trim().min(1).max(255),
    secureUrl: z.string().trim().url().max(500),
    resourceType: z.enum(ATTACHMENT_RESOURCE_TYPES),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
    sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
    originalFilename: z.string().trim().min(1).max(200),
  })
  .strict()

export const createAuditLogSchema = z
  .object({
    actorUserId: mongoObjectIdSchema,
    actorRole: z.enum([
      'SUPER_ADMIN',
      'CATALOGUE_MANAGER',
      'SALES_MANAGER',
      'ADMIN',
      'DESIGNER',
      'PROJECT_ENGINEER',
      'CUSTOMER',
    ]),
    action: z.string().trim().min(2).max(100),
    entityType: z.enum(AUDIT_ENTITY_TYPES),
    entityId: z.string().trim().min(1).max(120),
    metadata: z.record(z.string().max(64), z.unknown()).default({}),
  })
  .strict()

// Inferred input types for repositories
export type CreateRoomCategoryInput = z.infer<typeof createRoomCategorySchema>
export type UpdateRoomCategoryInput = z.infer<typeof updateRoomCategorySchema>
export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
export type CreateProductImageInput = z.infer<typeof createProductImageSchema>
export type UpdateProductImageInput = z.infer<typeof updateProductImageSchema>
export type CreateMaterialInput = z.infer<typeof createMaterialSchema>
export type UpdateMaterialInput = z.infer<typeof updateMaterialSchema>
export type CreateFinishInput = z.infer<typeof createFinishSchema>
export type UpdateFinishInput = z.infer<typeof updateFinishSchema>
export type CreateProductOptionInput = z.infer<typeof createProductOptionSchema>
export type UpdateProductOptionInput = z.infer<typeof updateProductOptionSchema>
export type CreatePricingVersionInput = z.infer<typeof createPricingVersionSchema>
export type CreatePricingRuleInput = z.infer<typeof createPricingRuleSchema>
export type UpdatePricingRuleInput = z.infer<typeof updatePricingRuleSchema>
export type CreateInteriorPackageInput = z.infer<typeof createInteriorPackageSchema>
export type UpdateInteriorPackageInput = z.infer<typeof updateInteriorPackageSchema>
export type CreatePackageInclusionInput = z.infer<typeof createPackageInclusionSchema>
export type CreateCustomerProjectInput = z.infer<typeof createCustomerProjectSchema>
export type UpdateCustomerProjectInput = z.infer<typeof updateCustomerProjectSchema>
export type CreateProjectRoomInput = z.infer<typeof createProjectRoomSchema>
export type UpdateProjectRoomInput = z.infer<typeof updateProjectRoomSchema>
export type CreateProjectSelectionInput = z.infer<typeof createProjectSelectionSchema>
export type UpdateProjectSelectionInput = z.infer<typeof updateProjectSelectionSchema>
export type CreateQuotationRequestInput = z.infer<typeof createQuotationRequestSchema>
export type UpdateQuotationStatusInput = z.infer<typeof updateQuotationStatusSchema>
export type CreateProjectAttachmentInput = z.infer<typeof createProjectAttachmentSchema>
export type CreateAuditLogInput = z.infer<typeof createAuditLogSchema>
