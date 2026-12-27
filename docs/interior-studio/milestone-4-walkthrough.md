# Phase 1 — Milestone 4 Walkthrough: API Integration & Guest Project Persistence

**Module:** Green & Young — Smart Interior Studio  
**Scope:** Public Catalogue APIs, Guest Project Persistence (`HttpOnly` Cookie Auth), Live Estimate API, Quotation Snapshot & Lock API, Protected Admin RBAC & Audit APIs, and Rate-Limiting Extension  
**Status:** Complete & Verified (Awaiting Approval for Milestone 5)

---

## 1. Files Created and Modified

### Shared API, Auth, Estimate & Audit Helpers (Created)
- `lib/interior/api/responses.ts` — Standard `{ success: true, data, meta? }` and `{ success: false, error: { code, message, details? } }` response envelopes, `NO_STORE_HEADERS`, bounded `parsePagination`, safe `parseJsonBody`, `InteriorApiError`, and centralized `handleInteriorApiError` mapping `ZodError`, `PricingValidationError`, `InteriorDataError`, and `AdminAuthError` without stack or secret leaks.
- `lib/interior/api/guest-auth.ts` — `gy_studio_token` `HttpOnly` cookie serializer (`SameSite=Lax`, `Secure` in production, `Path=/api/interior`, `Max-Age=30d`), token extractor (`Cookie` first with `X-Project-Token` fallback), and `requireProjectAccess` constant-time ownership guard.
- `lib/interior/api/estimate-service.ts` — Server-side orchestrator loading trusted MongoDB documents and invoking `calculateProjectEstimate` from Milestone 3 for Mode A (single-product preview), Mode B (persisted project estimate), and public catalogue pricing summaries.
- `lib/interior/api/admin-audit.ts` — `recordAdminAudit` wrapper around `appendAuditLog` with automatic secret/token key redaction.

### Additive Repository Helpers (Modified — Zero Breaking Changes to Milestone 2)
- `lib/interior/repositories/pricing.ts` — Added `getPricingVersionById`, `getPricingRuleById`, `updatePricingVersion` (immutability guard on `PUBLISHED`/`SUPERSEDED`), `publishPricingVersion` (overlapping effective-window check + atomic publish), and `softDeletePricingRule`.
- `lib/interior/repositories/projects.ts` — Added `listCustomerProjects` (strict `{ guestTokenHash: 0 }` projection), `lockProjectForQuotation` (atomic conditional `DRAFT|ESTIMATED -> QUOTATION_SUBMITTED`), `softDeleteProjectRoom`, and `softDeleteProjectSelection`.
- `lib/interior/repositories/quotations.ts` — Added `getQuotationRequestById` and `getQuotationRequestByProjectId`.
- `lib/interior/repositories/packages.ts` — Added `softDeleteInteriorPackage`.
- `lib/interior/repositories/audit-logs.ts` — Added `listAuditLogs` with bounded pagination and filters.

### Public Catalogue APIs (Created — 5 Route Handlers)
- `app/api/interior/rooms/route.ts` — `GET /api/interior/rooms` (active rooms ordered by `sortOrder`, optional `includeCounts=true` counting published products only)
- `app/api/interior/products/route.ts` — `GET /api/interior/products` (published products, bounded pagination `limit <= 40`, filters `roomId`, `roomSlug`, `search`, `tier`, `featured`, primary image, active indicative pricing status)
- `app/api/interior/products/[id]/route.ts` — `GET /api/interior/products/[id]` (lookup by ObjectId or slug, published only, ordered gallery, allowed active materials, compatible active finishes & colour palettes, active options, dimension constraints, pricing status)
- `app/api/interior/materials/route.ts` — `GET /api/interior/materials` (active materials, optional `category`, `productId`, `includeFinishes=true` via `Finish.compatibleMaterialIds`)
- `app/api/interior/packages/route.ts` — `GET /api/interior/packages` (active packages + published inclusion summaries; no invented discounts)

### Guest Project, Estimate & Quotation APIs (Created — 4 Route Handlers)
- `app/api/interior/projects/route.ts` — `POST /api/interior/projects` (creates guest project + optional `initialRooms`, sets `HttpOnly` `gy_studio_token` cookie, returns `201` with `Cache-Control: no-store`, never returns `guestTokenHash` or raw token in JSON)
- `app/api/interior/projects/[id]/route.ts` — `GET, PATCH /api/interior/projects/[id]` (ownership-verified resume & update; validates products/materials/finishes/options/dimensions server-side; rejects client price fields; returns `409 PROJECT_LOCKED` after quotation submission; recalculates live estimate)
- `app/api/interior/estimates/route.ts` — `POST /api/interior/estimates` (Mode A `SINGLE_PRODUCT` public preview + Mode B `PROJECT` authorised estimate; integer paise output; `taxPolicyStatus: 'NOT_CONFIGURED'`; `Cache-Control: no-store`)
- `app/api/interior/quotations/route.ts` — `POST /api/interior/quotations` (guest-token-verified; rejects empty projects; re-runs pricing engine; atomically locks project via `lockProjectForQuotation`; persists immutable `frozenEstimateSnapshot`; idempotent on duplicate submission; non-fatal HTML-escaped Resend notification email)

### Protected Admin APIs (Created — 20 Route Handlers)
- Catalogue (`CATALOGUE_ROLES`):
  - `app/api/admin/interior/rooms/route.ts`, `app/api/admin/interior/rooms/[id]/route.ts`
  - `app/api/admin/interior/products/route.ts`, `app/api/admin/interior/products/[id]/route.ts`
  - `app/api/admin/interior/materials/route.ts`, `app/api/admin/interior/materials/[id]/route.ts`
  - `app/api/admin/interior/finishes/route.ts`, `app/api/admin/interior/finishes/[id]/route.ts`
  - `app/api/admin/interior/packages/route.ts`, `app/api/admin/interior/packages/[id]/route.ts`
- Pricing (`CATALOGUE_ROLES` for drafts; `SUPER_ADMIN_ROLES` for approval & publishing):
  - `app/api/admin/interior/pricing-versions/route.ts`, `app/api/admin/interior/pricing-versions/[id]/route.ts`, `app/api/admin/interior/pricing-versions/[id]/publish/route.ts`
  - `app/api/admin/interior/pricing-rules/route.ts`, `app/api/admin/interior/pricing-rules/[id]/route.ts`
- Sales & Audit (`SALES_ROLES` / `SUPER_ADMIN_ROLES`):
  - `app/api/admin/interior/projects/route.ts`, `app/api/admin/interior/projects/[id]/route.ts`
  - `app/api/admin/interior/enquiries/route.ts`, `app/api/admin/interior/enquiries/[id]/route.ts`
  - `app/api/admin/interior/audit-logs/route.ts`

### Rate Limiting & Verification (Modified / Created)
- `proxy.ts` — Extended per-instance rate limiting to `POST /api/interior/projects` (20/min), `PATCH /api/interior/projects/*` (60/min), `POST /api/interior/estimates` (60/min), and `POST /api/interior/quotations` (5/min), and updated `config.matcher`.
- `scripts/verify-interior-apis.ts` — Dependency-free, zero-DB-I/O verification suite covering API envelopes, error mapping, pagination clamping, public pricing summary rules, and guest token isolation.

---

## 2. Schema & Contract Reconciliation Notes

- **Money Representation:** Strictly preserved Milestone 2 & 3 integer paise fields (`ratePaise`, `minChargePaise`, `subtotalPaise`, `installationTotalPaise`, `estimatedTotalPaise`, `currency: 'INR'`).
- **Deferred Optional Schema Fields:** Kept Milestone 2 schemas 100% intact without unrequested schema migrations. `quotationReference` (`QT-<projectCodeSuffix>`) is derived deterministically from `projectCode` in the quotation response and `frozenEstimateSnapshot`. Optional future fields (`expectedMoveInDate`, `assignedToUserId` on `QuotationRequest`, `packageId` on `CustomerProject`, and a unique index on `interior_quotation_requests.projectId`) remain documented for a future schema increment if needed.
- **Attachments Endpoint Deferred (`POST /api/interior/attachments`):** Intentionally deferred per Milestone 4 Section 9. `lib/cloudinary.ts` currently uses standard public `cloudinary.uploader.upload` without authenticated/private delivery (`type: 'authenticated'`) or signed proxy downloads. Exposing customer floorplans or sensitive documents via public Cloudinary URLs would violate privacy requirements.

---

## 3. Verification Commands & Results

1. **TypeScript Typecheck**
   - Command: `npx tsc --noEmit`
   - Result: **PASS** (Exit code `0`, 0 errors)
2. **ESLint on Milestone 4 Scope**
   - Command: `npx eslint lib/interior/ app/api/interior/ app/api/admin/interior/ proxy.ts scripts/verify-interior-apis.ts`
   - Result: **PASS** (Exit code `0`, 0 errors, 0 warnings)
3. **Dependency-Free Contract & Security Helper Suite**
   - Command: Compiled `scripts/verify-interior-apis.ts` to scratch CommonJS and executed via Node 22.
   - Result: **PASS** (`Milestone 4 API contract verification: 9/9 groups PASSED`, exit code `0`, zero DB writes)
4. **Production Next.js Webpack Build**
   - Command: `npx next build --webpack`
   - Result: **PASS** (Exit code `0`; all 29 new `/api/interior/*` and `/api/admin/interior/*` routes compiled cleanly)
5. **Live HTTP Security Probes (`next start -p 3099`, Zero DB Writes)**
   - `GET /api/admin/interior/rooms` (unauth) -> `HTTP 401 UNAUTHORIZED`, `Cache-Control: no-store, no-cache, must-revalidate, private`
   - `GET /api/admin/interior/audit-logs` (unauth) -> `HTTP 401 UNAUTHORIZED`, `Cache-Control: no-store...`
   - `GET /api/admin/interior/enquiries` (unauth) -> `HTTP 401 UNAUTHORIZED`, `Cache-Control: no-store...`
   - `GET /api/interior/projects/507f1f77bcf86cd799439011` (missing token) -> `HTTP 401 MISSING_TOKEN`, `Cache-Control: no-store...`
   - `GET /api/interior/projects/507f1f77bcf86cd799439011` (invalid token) -> `HTTP 403 INVALID_TOKEN`, `Cache-Control: no-store...`
   - `POST /api/interior/projects` (tampered `estimatedTotalPaise`) -> `HTTP 400 VALIDATION_ERROR`, `Cache-Control: no-store...`
   - `POST /api/interior/estimates` (tampered `ratePaise`) -> `HTTP 400 VALIDATION_ERROR`, `Cache-Control: no-store...`
   - `POST /api/interior/quotations` (missing token) -> `HTTP 401 MISSING_TOKEN`, `Cache-Control: no-store...`

---

## 4. Known Limitations & Confirmations

- **Rate Limiter:** `proxy.ts` uses an in-memory per-instance map; multi-instance serverless production deployments should back rate limiting with a shared store (e.g., Redis / Upstash).
- **Live End-to-End DB Integration Tests:** Not executed against production MongoDB Atlas to preserve production data integrity. Should be executed against an isolated local or staging MongoDB database once provisioned.
- **Attachments API:** Deferred pending private/authenticated Cloudinary storage configuration.
- **Confirmations:**
  - No production MongoDB data or indexes were read-mutated or modified.
  - No new npm dependencies were installed.
  - No UI pages (`/interior-studio/*` or `/admin/interior/*`) were created (reserved for Milestone 5+).
  - No `git commit` or `git push` commands were executed.
