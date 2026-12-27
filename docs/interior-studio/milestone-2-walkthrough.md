# Phase 1 — Milestone 2 Walkthrough: MongoDB Foundation & Data Layer

**Project:** Green & Young — Smart Interior Studio  
**Phase:** Phase 1 — Foundation & Core Implementation (Milestone 2 of 5)  
**Scope:** Typed, Zod-validated, indexed native MongoDB data foundation and guest-project token security utilities. Zero pricing engine calculations, HTTP routes, UI pages, or upload/email workflows were implemented.

---

## 1. Changed Files List

| File | Action | Purpose |
|---|---|---|
| `lib/interior/constants.ts` | Created | All 16 `interior_*` collection names (`INTERIOR_COLLECTIONS`), `MONEY_CURRENCY = 'INR'`, and domain string-union enums. |
| `lib/interior/types.ts` | Created | Strict MongoDB document interfaces (`*Doc`) and public DTOs (`PublicCustomerProjectRecord` explicitly omitting `guestTokenHash`) for all 16 entities. |
| `lib/interior/schemas.ts` | Created | Strict Zod schemas (`.strict()`) for ObjectIds, slugs, bounded dimensions, integer quantities, integer paise rates, and create/update inputs; inferred TS input types. |
| `lib/interior/security/guest-project-token.ts` | Created | Server-only CSPRNG 256-bit guest token generator, SHA-256 hasher, timing-safe verifier (`crypto.timingSafeEqual`), and non-sequential `projectCode` generator. |
| `lib/interior/collections.ts` | Created | Reuses `getDb()` (`lib/mongodb.ts`) and `normalizeDoc`/`normalizeDocs` (`lib/db-helpers.ts`); exports typed `InteriorCollections`, `InteriorDataError`, strict `parseObjectId`, and Mongo duplicate-key (`11000`) translation. |
| `lib/interior/repositories/room-categories.ts` | Created | CRUD + soft delete for `interior_room_categories`. |
| `lib/interior/repositories/products.ts` | Created | CRUD + soft delete for `interior_products` and `interior_product_images`. |
| `lib/interior/repositories/materials.ts` | Created | CRUD + soft delete for `interior_materials`. |
| `lib/interior/repositories/finishes.ts` | Created | CRUD + soft delete + material-compatibility filter for `interior_finishes`. |
| `lib/interior/repositories/product-options.ts` | Created | CRUD + soft delete for `interior_product_options`. |
| `lib/interior/repositories/pricing.ts` | Created | Data-access CRUD/reads for `interior_pricing_versions` and `interior_pricing_rules` (no calculation or approval workflows). |
| `lib/interior/repositories/packages.ts` | Created | CRUD for `interior_packages` and `interior_package_inclusions`. |
| `lib/interior/repositories/projects.ts` | Created | CRUD for `interior_customer_projects` (with `{ guestTokenHash: 0 }` projection on all normal reads), `interior_project_rooms`, and `interior_project_selections`. |
| `lib/interior/repositories/quotations.ts` | Created | Persistence for `interior_quotation_requests` (no submission/email logic). |
| `lib/interior/repositories/attachments.ts` | Created | Metadata-only persistence for `interior_project_attachments` (no upload logic). |
| `lib/interior/repositories/audit-logs.ts` | Created | Append-only `appendAuditLog` (automatically strips sensitive keys) + read queries for `interior_audit_logs`. |
| `scripts/init-interior-indexes.ts` | Created | Idempotent, production-guarded MongoDB index initialisation script covering all 16 `interior_*` collections (28 indexes). |

---

## 2. Collection & Model Report

Zero conflicts with existing website collections (`appointments`, `before_after_images`, `bookings`, `categories`, `experience_packages`, `gallery_images`, `hero_analytics`, `hero_slides`, `inquiries`, `newsletter_subscribers`, `portfolio_items`, `promotions`, `services`, `settings`, `staff`) or Better Auth's `user` collection (reused for staff identity; no `interior_admin_users` collection created).

### Key Design Decisions
- **Money Representation**: **Integer paise** (`1 INR = 100 paise`, `ratePaise`, `minChargePaise`) for `FLAT`/`PER_UNIT` amounts and bounded `0..500` percentage for `PERCENTAGE` adjustments — eliminates floating-point rounding drift.
- **Material ↔ Finish Compatibility**: Single directional source of truth on `Finish.compatibleMaterialIds: ObjectId[]` (indexed via multikey index) — avoids duplicate bidirectional sync drift.
- **Soft Delete & Slug Uniqueness**: Soft-deletable collections use `deletedAt: Date | null` with partial unique indexes (`partialFilterExpression: { deletedAt: null }`), allowing archived slugs to be reused cleanly.
- **Guest Security**: `CustomerProject` stores only `guestTokenHash` (never raw tokens), and all public read methods apply `{ guestTokenHash: 0 }` projection.
- **Append-Only Audit**: `AuditLog` has no soft-delete, update, or delete methods and automatically strips forbidden keys (`password`, `secret`, `token`, `cookie`, `apiKey`, `authorization`, `session`) from `metadata`.

---

## 3. Validation Schemas & Rejected-Input Examples

Implemented in `lib/interior/schemas.ts` using Zod v4 `.strict()` objects:
- **ObjectId Validation**: `mongoObjectIdSchema` enforces `/^[a-f\d]{24}$/i` — rejects `"not-an-id"`, legacy UUIDs (`"550e8400-e29b-41d4-a716-446655440000"`), and 23-char strings before any DB call.
- **Numeric & Dimension Guards**: Rejects negative (`-5`), zero (`0`), `NaN`, and `Infinity` dimensions; enforces integer `1..1000` quantities and integer `0..10000` sort orders.
- **Anti-Mass-Assignment & Price Tampering Prevention**: `createCustomerProjectSchema`, `createProjectSelectionSchema`, and `updateProjectSelectionSchema` use `.strict()` and reject any unexpected `price`, `rate`, `ratePaise`, `subtotal`, `total`, or `guestTokenHash` fields.

---

## 4. Repository Methods & Reused Helpers

- **Reused Existing Helpers**: `getDb()` from `lib/mongodb.ts` and `normalizeDoc` / `normalizeDocs` from `lib/db-helpers.ts` (zero duplicate connection pools or ORMs).
- **11 Focused Repositories**: `room-categories`, `products` (+ images), `materials`, `finishes`, `product-options`, `pricing` (versions + rules), `packages` (+ inclusions), `projects` (+ rooms + selections), `quotations`, `attachments`, and `audit-logs`.
- **Error Consistency**: `parseObjectId` throws `InteriorDataError('INVALID_ID')` before querying; missing documents throw `InteriorDataError('NOT_FOUND')`; Mongo error code `11000` translates to `InteriorDataError('DUPLICATE_KEY')`.

---

## 5. Index Report (`scripts/init-interior-indexes.ts`)

- **28 idempotent indexes** across all 16 `interior_*` collections using `createIndex()` only (never drops/rebuilds existing indexes).
- **Partial Unique Indexes**:
  - Soft-deletable slugs (`deletedAt: null`) on `room_categories`, `products`, `materials`, `finishes`, `packages`.
  - Optional fields: `products.sku` (`{ sku: { $type: 'string' }, deletedAt: null }`) and `customer_projects.guestTokenHash` (`{ guestTokenHash: { $type: 'string' }, deletedAt: null }`) — prevents multiple `null`/missing documents from colliding.
  - Compound uniqueness: `pricing_rules` unique on `(pricingVersionId, productId)` where `deletedAt: null`.
- **No TTL Deletion Indexes**: Projects, quotations, and audit logs are never auto-deleted by MongoDB TTL.
- **Production Guard**: Refuses execution if `NODE_ENV === 'production'`, if `ALLOW_INTERIOR_INDEX_INIT !== 'true'`, or if `MONGODB_DB` contains `prod`.
- **Live DB Idempotency Run**: **NOT TESTED** against a live MongoDB instance in this session because `.env` points to the live Atlas database and no isolated local MongoDB server is running (zero production DB access performed).

---

## 6. Guest-Project Token Utility Report (`lib/interior/security/guest-project-token.ts`)

- **Entropy**: `crypto.randomBytes(32).toString('base64url')` — 256 bits (32 bytes / 43 URL-safe chars), never `Math.random()` or `ObjectId`.
- **Hashing**: Deterministic `SHA-256` hex digest (64 chars) after validating strict 43-char token format.
- **Verification**: `verifyGuestProjectToken` validates both token and 64-hex hash formats, then compares raw digest buffers via `crypto.timingSafeEqual`.
- **Project Codes**: `generateProjectCode()` generates non-sequential CSPRNG codes (`GY-XXXX-XXXX`) to prevent enumeration.

---

## 7. Seed-Data Report

- **Intentionally Omitted** (`scripts/seed-interior-dev.ts` not created): Per Milestone 2 guidelines, no approved commercial catalogue examples or prices exist yet, so the catalogue starts empty and zero invented rates or fake commercial data were added.

---

## 8. Verification Commands & Results

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **PASS (`exit 0`)** |
| Milestone 2 ESLint | `npx eslint lib/interior/ scripts/init-interior-indexes.ts` | **PASS (`exit 0`)** — 0 errors, 0 warnings |
| Production Build (Webpack) | `npx next build --webpack` | **PASS (`exit 0`)** — compiled in `5.9s`, TypeScript in `6.9s`, `25/25` static pages |
| Schema & Token Assertions (24 assertions) | Compiled `constants.ts`, `schemas.ts`, `guest-project-token.ts` to scratch & ran `run-verify-m2.cjs` | **PASS (`24/24`, `exit 0`)** — valid schemas pass, malformed ObjectIds/UUIDs rejected, negative/zero/`NaN`/`Infinity` dimensions & non-integer quantities rejected, client `price`/`ratePaise`/`subtotal`/`total`/`guestTokenHash` rejected, 256-bit entropy + deterministic SHA-256 + timing-safe verification verified |
| Live MongoDB Index Script Double-Run | `scripts/init-interior-indexes.ts` | **NOT TESTED** — no isolated non-production MongoDB instance available locally (production Atlas DB untouched) |

---

## 9. Known Issues & Schema Decisions for Review

1. **Running `scripts/init-interior-indexes.ts`**: Project has no `tsx` dependency installed; once an isolated local/staging MongoDB is available, the script can be executed via `npx tsx scripts/init-interior-indexes.ts` (or compiled with `tsc`) with `ALLOW_INTERIOR_INDEX_INIT=true`.
2. **Money Representation Confirmation**: Confirm integer paise (`ratePaise`) is approved before Milestone 3 builds the pricing engine on top of it.
3. **Compatibility Direction Confirmation**: Confirm `Finish.compatibleMaterialIds` as the single source of truth for material-finish compatibility.

---

## 10. Dependency Report

- **Added**: None (`0` packages).
- **Removed**: None (`0` packages).
- **Updated**: None (`0` packages).

---

## 11. Safety Confirmations

- **Production database was NOT accessed or modified** (no index script or repository write was executed against Atlas).
- **No commits or pushes were made.**

---

## 12. Diff Summary

- **17 new server-only foundation files** added under `lib/interior/` (16 files) and `scripts/init-interior-indexes.ts` (1 file), plus this walkthrough at `docs/interior-studio/milestone-2-walkthrough.md`. Zero existing website pages, API routes, or Better Auth schemas were modified.
