# 04 — Database Design

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio  
> **Actual Database Verified:** MongoDB via native `mongodb ^7.7.0` driver (`lib/mongodb.ts`). **No SQL database or ORM (Prisma/Drizzle) is installed.**

---

## 1. Architectural Recommendation: Native MongoDB vs. Adding SQL/ORM

- **Recommendation**: **Stay on the existing native MongoDB driver** with dedicated `interior_*` collections, strict Zod schemas (`lib/interior/schemas.ts`), a typed repository layer (`lib/interior/repositories/`), and an idempotent index-initialization script (`scripts/init-interior-indexes.ts`).
- **Why**: Avoids introducing a second database engine, extra hosting cost, and dual-auth complexity (`better-auth` already uses `mongodbAdapter(db)`).
- **Relational Integrity in MongoDB**: Enforced via normalized `ObjectId` references, unique/compound indexes, soft-delete flags (`deletedAt`), and **immutable embedded snapshots** on submitted estimates and quotations so historical pricing is 100% reproducible even when catalogue items or rates change later.

---

## 2. Proposed Data Model (17 Collections)

> All collections share standard audit fields: `_id: ObjectId`, `createdAt: Date`, `updatedAt: Date`, and where applicable `deletedAt: Date | null` (soft delete).

### 1. `interior_room_categories` (`RoomCategory`)
- **Purpose**: Master list of designable rooms (Living Lounge, Modular Kitchen, Master Bedroom, Walk-in Wardrobe, Mandir, Dining, Spa Bath).
- **Key Fields**: `name`, `slug`, `description`, `iconName`, `coverImage`, `defaultDimensionUnit` (`'SQFT' | 'RFT' | 'UNIT'`), `sortOrder`, `status` (`'ACTIVE' | 'INACTIVE'`), `deletedAt`.
- **Relationships**: Referenced by `Product.roomCategoryId`, `ProjectRoom.roomCategoryId`, `PackageInclusion.roomCategoryId`.
- **Unique Constraints & Indexes**: Unique `{ slug: 1 }` (partial filter `deletedAt: null`); index `{ status: 1, sortOrder: 1 }`.

### 2. `interior_products` (`Product`)
- **Purpose**: Admin-managed interior design items/units (e.g., "L-Shaped German Island Kitchen", "Fluted Walnut TV Console").
- **Key Fields**: `roomCategoryId` (`ObjectId`), `name`, `slug`, `sku`, `shortDescription`, `description`, `pricingMethod` (`'FIXED' | 'PER_SQFT' | 'PER_RFT' | 'PER_UNIT' | 'CUSTOM_QUOTE'`), `allowedMaterialIds` (`ObjectId[]`), `allowedFinishIds` (`ObjectId[]`), `defaultMaterialId`, `defaultFinishId`, `dimensionConstraints` (`{ minLengthFt, maxLengthFt, minHeightFt, maxHeightFt, minAreaSqft, maxAreaSqft }`), `leadTimeDays`, `warrantyYears`, `isFeatured`, `status` (`'DRAFT' | 'PUBLISHED' | 'ARCHIVED'`), `deletedAt`.
- **Relationships**: Belongs to `RoomCategory`; has many `ProductImage`, `ProductOption`, `PricingRule`; references `Material[]` & `Finish[]`.
- **Unique Constraints & Indexes**: Unique `{ slug: 1 }`, unique `{ sku: 1 }` (sparse); compound `{ roomCategoryId: 1, status: 1, isFeatured: -1 }`.

### 3. `interior_product_images` (`ProductImage`)
- **Purpose**: Ordered gallery images and variant-specific previews for each product.
- **Key Fields**: `productId` (`ObjectId`), `url` (Cloudinary `secure_url`), `publicId` (Cloudinary asset ID), `altText`, `materialId` (optional variant match), `finishId` (optional variant match), `isPrimary` (`boolean`), `sortOrder`, `deletedAt`.
- **Indexes**: `{ productId: 1, sortOrder: 1 }`, `{ productId: 1, isPrimary: 1 }`.

### 4. `interior_materials` (`Material`)
- **Purpose**: Core structural/surface materials (e.g., BWP Marine Ply, HDHMR, Italian Statuario Marble, Quartz, Fluted Walnut Veneer).
- **Key Fields**: `name`, `slug`, `code`, `category` (`'CORE' | 'SURFACE' | 'HARDWARE' | 'STONE' | 'GLASS'`), `description`, `swatchImageUrl`, `tier` (`'ESSENTIAL' | 'PREMIUM' | 'LUXURY'`), `rateAdjustmentType` (`'FLAT' | 'PER_UNIT' | 'PERCENTAGE'`), `rateAdjustmentValue` (`number`), `status` (`'ACTIVE' | 'INACTIVE'`), `deletedAt`.
- **Unique Constraints & Indexes**: Unique `{ slug: 1 }`, unique `{ code: 1 }`; index `{ category: 1, status: 1 }`.

### 5. `interior_finishes` (`Finish`)
- **Purpose**: Surface finishes & colour palettes (e.g., Matte PU, Acrylic High-Gloss, Veneer Satin, Champagne Brass).
- **Key Fields**: `name`, `slug`, `code`, `compatibleMaterialIds` (`ObjectId[]`), `colourPalette` (`Array<{ name: string; hex: string; swatchUrl?: string }>`), `rateAdjustmentType` (`'FLAT' | 'PER_UNIT' | 'PERCENTAGE'`), `rateAdjustmentValue` (`number`), `status` (`'ACTIVE' | 'INACTIVE'`), `deletedAt`.
- **Unique Constraints & Indexes**: Unique `{ slug: 1 }`, unique `{ code: 1 }`; index `{ status: 1 }`.

### 6. `interior_product_options` (`ProductOption`)
- **Purpose**: Configurable add-ons or structural variants per product (e.g., "Soft-Close Blum Tandembox", "Profile LED Strip", "Corner Magic Carousel").
- **Key Fields**: `productId` (`ObjectId`), `groupName` (e.g., `"Hardware"`, `"Lighting"`), `label`, `code`, `selectionType` (`'SINGLE' | 'MULTI'`), `isRequired`, `priceDelta` (`number`), `sortOrder`, `status` (`'ACTIVE' | 'INACTIVE'`), `deletedAt`.
- **Indexes**: `{ productId: 1, status: 1, sortOrder: 1 }`.

### 7. `interior_pricing_versions` (`PricingVersion`)
- **Purpose**: Immutable version headers for rate cards (e.g., `v2026.1-Q1`) so every estimate and quotation references the exact pricing version active at calculation time.
- **Key Fields**: `versionCode` (e.g. `"2026.01"`), `name`, `notes`, `currency` (`'INR'`), `defaultInstallationPercent` (`number`), `gstPercent` (`number`), `status` (`'DRAFT' | 'APPROVED' | 'PUBLISHED' | 'SUPERSEDED'`), `effectiveFrom`, `effectiveTo`, `publishedBy` (`ObjectId`), `publishedAt`.
- **Unique Constraints & Indexes**: Unique `{ versionCode: 1 }`; index `{ status: 1, effectiveFrom: -1 }`.

### 8. `interior_pricing_rules` (`PricingRule`)
- **Purpose**: Authoritative server-side pricing rules linking a `Product` to a `PricingVersion`.
- **Key Fields**: `pricingVersionId` (`ObjectId`), `productId` (`ObjectId`), `pricingMethod` (`'FIXED' | 'PER_SQFT' | 'PER_RFT' | 'PER_UNIT' | 'CUSTOM_QUOTE'`), `baseRate` (`number`), `minCharge` (`number | null`), `installationChargeType` (`'FLAT' | 'PERCENTAGE'`), `installationChargeValue` (`number`), `additionalCharges` (`Array<{ label: string; amount: number }>`), `discountPercent` (`number`), `approvedBy` (`ObjectId | null`), `approvedAt` (`Date | null`), `status` (`'DRAFT' | 'APPROVED' | 'ARCHIVED'`), `deletedAt`.
- **Unique Constraints & Indexes**: Unique `{ pricingVersionId: 1, productId: 1 }` (partial filter `deletedAt: null`); index `{ productId: 1, status: 1 }`.

### 9. `interior_packages` (`InteriorPackage`)
- **Purpose**: Curated turnkey bundles (e.g., "3 BHK Signature Luxury Suite") that can pre-populate a customer project.
- **Key Fields**: `name`, `slug`, `propertyTypes` (`string[]`), `bhkConfigs` (`string[]`), `tier` (`'ESSENTIAL' | 'SIGNATURE' | 'BESPOKE'`), `description`, `heroImage`, `indicativeDiscountPercent`, `status` (`'DRAFT' | 'PUBLISHED' | 'ARCHIVED'`), `sortOrder`, `deletedAt`.
- **Unique Constraints & Indexes**: Unique `{ slug: 1 }`; index `{ status: 1, sortOrder: 1 }`.

### 10. `interior_package_inclusions` (`PackageInclusion`)
- **Purpose**: Maps which rooms, products, default materials/finishes, and quantities belong to an `InteriorPackage`.
- **Key Fields**: `packageId` (`ObjectId`), `roomCategoryId` (`ObjectId`), `productId` (`ObjectId`), `defaultMaterialId`, `defaultFinishId`, `defaultQuantity`, `isOptional`, `sortOrder`.
- **Indexes**: `{ packageId: 1, sortOrder: 1 }`.

### 11. `interior_customer_projects` (`CustomerProject`)
- **Purpose**: Guest or logged-in visitor's interior planning workspace.
- **Key Fields**: `projectCode` (human-readable e.g. `"GY-2026-8492"`), `guestTokenHash` (SHA-256 hash of 256-bit random token — never store raw token!), `userId` (`ObjectId | null` for optional future login), `propertyType` (`'APARTMENT' | 'VILLA' | 'PENTHOUSE' | 'INDEPENDENT_FLOOR' | 'OFFICE'`), `bhkConfig` (`'1BHK' | '2BHK' | '3BHK' | '4BHK' | '5BHK_PLUS' | 'CUSTOM'`), `carpetAreaSqft` (`number`), `city`, `societyName`, `packageId` (`ObjectId | null`), `lastPricingVersionId` (`ObjectId | null`), `cachedEstimateSummary` (denormalized snapshot for fast list view), `status` (`'DRAFT' | 'ESTIMATED' | 'QUOTATION_SUBMITTED' | 'ARCHIVED'`), `expiresAt` (`Date | null` for stale anonymous drafts), `deletedAt`.
- **Unique Constraints & Indexes**: Unique `{ projectCode: 1 }`, unique `{ guestTokenHash: 1 }`; index `{ status: 1, updatedAt: -1 }`.

### 12. `interior_project_rooms` (`ProjectRoom`)
- **Purpose**: Specific rooms added to a `CustomerProject` (supports multiple bedrooms/baths in one project).
- **Key Fields**: `projectId` (`ObjectId`), `roomCategoryId` (`ObjectId`), `customLabel` (e.g., `"Master Bedroom"`, `"Kids Bedroom"`), `lengthFt`, `widthFt`, `heightFt`, `areaSqft`, `sortOrder`, `deletedAt`.
- **Indexes**: `{ projectId: 1, sortOrder: 1 }`.

### 13. `interior_project_selections` (`ProjectSelection`)
- **Purpose**: Individual configured products inside a `ProjectRoom`.
- **Key Fields**: `projectId` (`ObjectId`), `projectRoomId` (`ObjectId`), `productId` (`ObjectId`), `materialId` (`ObjectId | null`), `finishId` (`ObjectId | null`), `selectedColour` (`{ name: string; hex: string } | null`), `selectedOptionIds` (`ObjectId[]`), `dimensions` (`{ lengthFt?: number; widthFt?: number; heightFt?: number; runningFt?: number; areaSqft?: number }`), `quantity` (`number`), `notes`, `latestPricingSnapshot` (`{ pricingVersionId, pricingRuleId, status: 'PRICED' | 'QUOTATION_REQUIRED', unitRate, quantity, materialAdjustment, finishAdjustment, optionsTotal, additionalCharges, lineTotal, calculatedAt }`), `deletedAt`.
- **Indexes**: `{ projectId: 1, projectRoomId: 1 }`, `{ productId: 1 }`.

### 14. `interior_quotation_requests` (`QuotationRequest`)
- **Purpose**: Formal lead & immutable commercial snapshot when a customer submits their project for quotation.
- **Key Fields**: `quotationNumber` (e.g. `"GYQ-2026-00412"`), `projectId` (`ObjectId`), `customerName`, `phone`, `email`, `preferredContactMethod` (`'WHATSAPP' | 'CALL' | 'EMAIL'`), `expectedMoveInDate`, `budgetRange`, `notes`, `pricingVersionId` (`ObjectId | null`), `frozenEstimateSnapshot` (**full immutable JSON copy** of rooms, selections, material/finish names, pricing rules applied, subtotal, installation, discounts, tax/disclaimer, and any `QUOTATION_REQUIRED` items), `assignedToUserId` (`ObjectId | null`), `status` (`'NEW' | 'CONTACTED' | 'SITE_VISIT_SCHEDULED' | 'QUOTED' | 'WON' | 'LOST'`), `deletedAt`.
- **Unique Constraints & Indexes**: Unique `{ quotationNumber: 1 }`; index `{ status: 1, createdAt: -1 }`, `{ projectId: 1 }`.

### 15. `interior_project_attachments` (`ProjectAttachment`)
- **Purpose**: Floorplans, site photos, or inspiration files uploaded by guests or admins.
- **Key Fields**: `projectId` (`ObjectId`), `quotationRequestId` (`ObjectId | null`), `uploadedBy` (`'GUEST' | 'ADMIN'`), `fileName`, `mimeType`, `sizeBytes`, `storagePublicId` (Cloudinary private/authenticated public ID), `url`, `accessScope` (`'PROJECT_TOKEN_OR_ADMIN'`), `deletedAt`.
- **Indexes**: `{ projectId: 1 }`, `{ quotationRequestId: 1 }`.

### 16. `user` (`AdminUser` — Existing `better-auth` Collection)
- **Purpose**: Reuse existing `better-auth` `user` collection rather than duplicating user tables.
- **Key Fields (Existing + Proposed)**: `_id`, `email`, `name`, `emailVerified`, `role` (extend `Role` union to include `'SUPER_ADMIN' | 'CATALOGUE_MANAGER' | 'SALES_MANAGER' | 'ADMIN' | 'DESIGNER' | 'PROJECT_ENGINEER' | 'CUSTOMER'`), `isActive` (`boolean`), `lastLoginAt`.
- **Indexes**: Unique `{ email: 1 }` (managed by `better-auth`); add `{ role: 1 }`.

### 17. `interior_audit_logs` (`AuditLog`)
- **Purpose**: Tamper-evident trail of all admin catalogue, pricing rule, pricing version publish, and quotation status changes.
- **Key Fields**: `actorUserId` (`ObjectId`), `actorEmail`, `actorRole`, `action` (e.g. `'PRICING_RULE_APPROVED'`, `'PRICING_VERSION_PUBLISHED'`, `'PRODUCT_UPDATED'`, `'QUOTATION_STATUS_CHANGED'`), `entityType`, `entityId`, `beforeState` (redacted diff), `afterState`, `ipAddress`, `userAgent`, `createdAt`.
- **Soft Delete**: **Forbidden** (append-only collection).
- **Indexes**: `{ entityType: 1, entityId: 1, createdAt: -1 }`, `{ actorUserId: 1, createdAt: -1 }`, `{ createdAt: -1 }`.

---

## 3. Reproducibility & Guest Security Guarantees

- **Immutable Snapshots**: Every `QuotationRequest` stores `frozenEstimateSnapshot` with product names, dimensions, material/finish codes, pricing version code, and exact line math so future rate edits never alter historical quotes.
- **Token Security**: Guest projects issue a 32-byte CSPRNG token (`crypto.randomBytes(32).toString('hex')`); only its `SHA-256` hash is stored in `guestTokenHash`.
- **No Migrations Executed in Phase 0**: Index creation will be implemented in Sprint 01 via an idempotent Node script (`scripts/init-interior-indexes.ts`).
