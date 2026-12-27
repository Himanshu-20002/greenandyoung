# 09 — Security & Testing Strategy

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio

---

## 1. Security Audit of Existing Codebase (Verified Gaps)

| # | Severity | Existing File | Verified Security Gap | Required Remediation |
|---|---|---|---|---|
| 1 | **Critical** | `app/api/upload/route.ts` | Completely unauthenticated `POST` endpoint; accepts arbitrary base64 strings and arbitrary `folder` names into Cloudinary. | Require authenticated admin session (or scoped guest token for floorplans), enforce MIME/magic-byte whitelist, max `10 MB` size, and strict folder whitelist. |
| 2 | **Critical** | `app/admin/actions/*.ts` | Server Actions (e.g., `categories.ts`) perform DB writes without checking `auth.api.getSession()` or `user.role`. | Add `requireAdminRole(...)` at the top of every admin server action and API route. |
| 3 | **High** | `proxy.ts` | Checks only cookie *existence* (`better-auth.session_token`) and only when `NODE_ENV === 'production'`; does not verify session validity or admin role; rate limiter only covers `/api/bookings` and is in-memory per container. | Keep Edge cookie check as fast-fail, enforce full cryptographic session + RBAC verification in Node Server Components/Routes, and extend rate limiting to `/api/interior/projects`, `/estimates`, `/quotations`, and `/attachments`. |
| 4 | **High** | `app/api/estimate/route.ts` | No Zod validation; raw user strings interpolated directly into HTML email (`${newLead.fullName}`), enabling HTML injection in admin emails. | Validate with Zod and HTML-escape all user fields before email template rendering. |
| 5 | **Medium** | `next.config.js` & `next.config.mjs` | Dual config files; `ignoreBuildErrors: true` in `.mjs`; no CSP / `X-Frame-Options` / `X-Content-Type-Options` / `Referrer-Policy` headers configured. | Consolidate into one `next.config.mjs`, remove `ignoreBuildErrors`, and add standard security headers. |

---

## 2. Smart Interior Studio Security Controls

1. **Guest Project Token Security**:
   - Generate 256-bit cryptographically random tokens (`crypto.randomBytes(32).toString('hex')`); store only `SHA-256(token)` in `guestTokenHash`.
   - Deliver via `HttpOnly; Secure; SameSite=Lax` cookie (`gy_studio_token`) with timing-safe hash comparison (`crypto.timingSafeEqual`).
   - Never expose sequential IDs or allow enumerating projects by `projectCode` without the matching token.
2. **Pricing Manipulation Prevention**:
   - Client payloads may only send `{ productId, materialId, finishId, selectedOptionIds, dimensions, quantity }`.
   - Any client-supplied price/rate/discount field is stripped by Zod (`.strict()` or explicit schema pick).
   - Server validates material/finish compatibility and dimension min/max bounds against MongoDB before calculating.
3. **File Upload & Attachment Access Control**:
   - Floorplan uploads restricted to `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; max `10 MB`; uploaded to isolated `green-and-young/interior-studio/attachments/` folder using authenticated/signed Cloudinary URLs or proxied download endpoint checking project token or `SALES_MANAGER`/`SUPER_ADMIN` role.
4. **NoSQL Injection & XSS Prevention**:
   - Strict Zod validation on all query/body/path params (`ObjectId` regex `/^[a-f\d]{24}$/i`), disabling `$`-prefixed keys in nested objects, React's default escaping on frontend, and HTML escaping in Resend email templates.
5. **Audit Trail & Data Protection**:
   - Append-only `interior_audit_logs` on all admin mutations.
   - Mask/restrict PII (`phone`, `email`) in logs; expire stale unsubmitted anonymous `DRAFT` projects via TTL or scheduled cleanup (e.g., 90 days).

---

## 3. Performance Considerations

- **MongoDB Indexes**: Explicit compound indexes on `(roomCategoryId, status, sortOrder)`, `(pricingVersionId, productId)`, `(projectId, projectRoomId)`, and `(guestTokenHash)` to prevent collection scans.
- **Caching**: ISR (`revalidate = 60`) or `unstable_cache` with tag invalidation (`interior-catalog`) on public room/product reads; zero caching on dynamic project/estimate endpoints.
- **Debounced Live Estimates**: `300ms` debounce + `AbortController` on configurator changes so rapid clicks never race or flood `POST /api/interior/estimates`.

---

## 4. Testing Strategy

- **Installed Tools (Verified)**: `eslint ^9.39.4`, `eslint-config-next ^16.2.9`, `lighthouse ^13.4.0`. **No unit or E2E test runner is currently installed.** (None installed in Phase 0.)
- **Recommended Phase 1 Tooling Additions (Pending Approval)**: `vitest` (unit + API/pricing engine tests) and `@playwright/test` (E2E user & admin journeys).

### Required Test Coverage Matrix

| Test Layer | Scope | Key Assertions |
|---|---|---|
| **Unit (`vitest`)** | `lib/interior/pricing-engine.ts` | All 5 pricing methods (`FIXED`, `PER_SQFT`, `PER_RFT`, `PER_UNIT`, `CUSTOM_QUOTE`), minCharge floor, material/finish `FLAT`/`PER_UNIT`/`PERCENTAGE` adjustments, options, installation, discounts, missing rule → `QUOTATION_REQUIRED`, floating-point rounding. |
| **Unit (`vitest`)** | Zod schemas & compatibility guards | Rejects negative/out-of-range dimensions, incompatible material+finish pairs, invalid ObjectIds, injected price fields. |
| **Integration (`vitest`)** | `/api/interior/*` & `/api/admin/interior/*` | Guest project create/resume/patch with valid vs. invalid token (`401`/`403`), quotation freezes snapshot and locks project (`409`), RBAC blocks `CATALOGUE_MANAGER` from publishing pricing or viewing enquiries (`403`), audit log written on mutations. |
| **E2E (`playwright`)** | Customer Journey (Desktop + Mobile 390px) | Homepage Hub → Property setup → Room selection → Product configurator live price update → Reload persistence → My Project edit → Estimate breakdown → Quotation submission. |
| **E2E (`playwright`)** | Admin Journey | Login as `SUPER_ADMIN` / `CATALOGUE_MANAGER` → Create Room & Product → Draft & Publish `PricingVersion` → Verify live price appears on storefront → Review submitted enquiry snapshot. |
