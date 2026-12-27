# 05 — API Specification

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio  
> **Conventions:** Follows existing Next.js App Router Route Handlers (`app/api/**/route.ts`) with `zod` validation and consistent JSON envelopes: `{ success: true, data, meta? }` and `{ success: false, error: { code, message, details? } }`.

---

## 1. Public / Guest Customer Endpoints

### 1.1 `GET /api/interior/rooms`
- **Auth**: Public (Guest).
- **Query Params**: `?includeCounts=true` (optional).
- **Response (`200`)**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "67a...",
        "name": "Modular Kitchen",
        "slug": "modular-kitchen",
        "description": "...",
        "iconName": "Utensils",
        "coverImage": "https://res.cloudinary.com/...",
        "defaultDimensionUnit": "RFT",
        "productCount": 12
      }
    ]
  }
  ```
- **Errors**: `500 INTERNAL_ERROR`.

### 1.2 `GET /api/interior/products`
- **Auth**: Public (Guest).
- **Query Params**: `roomId` (or `roomSlug`), `search`, `tier`, `featured`, `page` (default `1`), `limit` (max `40`).
- **Validation**: Zod query schema; rejects invalid `ObjectId` format with `400`.
- **Response (`200`)**: Paginated list of `PUBLISHED` products with primary image, pricing method, and **indicative badge** (`startingRate` from active published `PricingVersion`, or `pricingStatus: "QUOTATION_REQUIRED"` if no approved rule exists). Never returns draft/archived products.

### 1.3 `GET /api/interior/products/:id`
- **Auth**: Public (Guest).
- **Path Param**: `id` (Mongo `ObjectId` or `slug`).
- **Response (`200`)**: Full product detail, ordered `images`, compatible `materials`, compatible `finishes` (with colour palettes), `options`, `dimensionConstraints`, and active pricing rule metadata (or `pricingStatus: "QUOTATION_REQUIRED"`).
- **Errors**: `400 INVALID_ID`, `404 PRODUCT_NOT_FOUND`.

### 1.4 `GET /api/interior/materials`
- **Auth**: Public (Guest).
- **Query Params**: `?category=SURFACE&productId=...&includeFinishes=true`.
- **Response (`200`)**: Active materials and (optionally) compatible finishes & colour swatches.

### 1.5 `POST /api/interior/projects`
- **Auth**: Guest (Public, rate-limited: 20 req/min/IP).
- **Request Body (Zod validated)**:
  ```json
  {
    "propertyType": "APARTMENT",
    "bhkConfig": "3BHK",
    "carpetAreaSqft": 1650,
    "city": "Noida",
    "societyName": "ATS Knightsbridge",
    "packageId": null,
    "rooms": [
      { "roomCategoryId": "67a...", "customLabel": "Living Lounge", "lengthFt": 18, "widthFt": 14 }
    ]
  }
  ```
- **Response (`201`)**: Sets `HttpOnly; SameSite=Lax; Secure` cookie `gy_studio_token` (or returns `guestToken` once for header fallback `x-project-token`) + `{ id, projectCode, propertyType, bhkConfig, rooms }`.
- **Errors**: `400 VALIDATION_ERROR`, `429 RATE_LIMITED`.

### 1.6 `GET /api/interior/projects/:id` & `PATCH /api/interior/projects/:id`
- **Auth**: Requires matching guest project token (`gy_studio_token` cookie or `x-project-token` header validated via SHA-256 hash against `guestTokenHash`) OR authenticated Admin.
- **PATCH Request Body**: Partial updates to property details, adding/removing `rooms`, or adding/updating/removing `selections` (`productId`, `materialId`, `finishId`, `selectedColour`, `selectedOptionIds`, `dimensions`, `quantity`).
- **Server-Side Validation**:
  - Verifies `productId` is `PUBLISHED`.
  - Verifies `materialId` ∈ `product.allowedMaterialIds` and `finishId` ∈ `product.allowedFinishIds` and finish is compatible with material.
  - Validates dimensions against `product.dimensionConstraints`.
- **Response (`200`)**: Updated project + automatically recalculated server-side estimate summary.
- **Errors**: `400 VALIDATION_ERROR`, `401 MISSING_TOKEN`, `403 INVALID_TOKEN`, `404 PROJECT_NOT_FOUND`, `409 PROJECT_LOCKED` (if already submitted).

### 1.7 `POST /api/interior/estimates`
- **Auth**: Guest project token (for project-level estimate) OR public (for single-product live configurator preview, rate-limited).
- **Request Body**: Either `{ projectId }` OR `{ productId, materialId, finishId, selectedOptionIds, dimensions, quantity }` (live preview before adding to project).
- **Response (`200`)**: Authoritative server-calculated breakdown (never trusts client prices):
  ```json
  {
    "success": true,
    "data": {
      "pricingVersionCode": "2026.01",
      "currency": "INR",
      "hasCustomQuoteItems": false,
      "items": [
        {
          "selectionId": "...",
          "productName": "L-Shaped German Kitchen",
          "status": "PRICED",
          "quantity": 18,
          "unit": "RFT",
          "baseRate": 22000,
          "materialAdjustment": 35000,
          "finishAdjustment": 18000,
          "optionsTotal": 12000,
          "additionalCharges": 5000,
          "componentCost": 466000
        }
      ],
      "subtotal": 466000,
      "installationTotal": 23300,
      "additionalChargesTotal": 0,
      "discountTotal": 0,
      "estimatedTotal": 489300,
      "indicativeRange": { "low": 465000, "high": 514000 },
      "disclaimer": "Indicative estimate subject to 3D laser site measurement."
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`, `403 INVALID_TOKEN`, `404 NOT_FOUND`.

### 1.8 `POST /api/interior/quotations`
- **Auth**: Guest project token (rate-limited: 5 req/min/IP).
- **Request Body**: `{ projectId, customerName, phone, email?, preferredContactMethod, expectedMoveInDate?, notes? }`.
- **Behavior**:
  1. Re-runs authoritative server-side pricing engine on the project.
  2. Saves immutable `QuotationRequest` with `frozenEstimateSnapshot`.
  3. Marks `CustomerProject.status = 'QUOTATION_SUBMITTED'`.
  4. Sends async Resend email notification to Admin + optional confirmation to customer.
- **Response (`201`)**: `{ quotationId, quotationNumber, estimatedTotal, hasCustomQuoteItems }`.
- **Errors**: `400 VALIDATION_ERROR` (e.g., empty project with 0 selections), `403 INVALID_TOKEN`, `429 RATE_LIMITED`.

### 1.9 `POST /api/interior/attachments`
- **Auth**: Guest project token or Admin (rate-limited).
- **Validation**: `multipart/form-data`, strict MIME whitelist (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`), max size `10 MB`.
- **Response (`201`)**: `{ attachmentId, fileName, mimeType }`.

---

## 2. Admin Endpoints (`/api/admin/interior/*`)

> **Authentication & RBAC**: Every admin endpoint MUST call `requireAdminRole([...])` on the server (using `auth.api.getSession({ headers })`), never trusting cookies alone, and MUST append an `AuditLog` entry on every `POST`/`PATCH`/`DELETE`.

| Endpoint | Methods | Allowed Roles | Purpose |
|---|---|---|---|
| `/api/admin/interior/rooms` & `/[id]` | `GET, POST, PATCH, DELETE` | `SUPER_ADMIN`, `CATALOGUE_MANAGER` | Room category CRUD (soft delete) |
| `/api/admin/interior/products` & `/[id]` | `GET, POST, PATCH, DELETE` | `SUPER_ADMIN`, `CATALOGUE_MANAGER` | Product, images, options CRUD |
| `/api/admin/interior/materials` & `/[id]` | `GET, POST, PATCH, DELETE` | `SUPER_ADMIN`, `CATALOGUE_MANAGER` | Material CRUD |
| `/api/admin/interior/finishes` & `/[id]` | `GET, POST, PATCH, DELETE` | `SUPER_ADMIN`, `CATALOGUE_MANAGER` | Finish & colour palette CRUD |
| `/api/admin/interior/pricing-versions` & `/[id]/publish` | `GET, POST, PATCH` | `SUPER_ADMIN` (publish), `CATALOGUE_MANAGER` (draft) | Versioned rate card lifecycle |
| `/api/admin/interior/pricing-rules` & `/[id]` | `GET, POST, PATCH, DELETE` | `SUPER_ADMIN` (approve), `CATALOGUE_MANAGER` (draft) | Product pricing rules |
| `/api/admin/interior/packages` & `/[id]` | `GET, POST, PATCH, DELETE` | `SUPER_ADMIN`, `CATALOGUE_MANAGER` | Package & inclusion management |
| `/api/admin/interior/projects` & `/[id]` | `GET` | `SUPER_ADMIN`, `SALES_MANAGER` | View customer projects |
| `/api/admin/interior/enquiries` & `/[id]` | `GET, PATCH` | `SUPER_ADMIN`, `SALES_MANAGER` | Manage quotation status & assignment |
| `/api/admin/interior/audit-logs` | `GET` | `SUPER_ADMIN` | Inspect audit trail |
