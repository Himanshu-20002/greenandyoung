# 10 — Sprint 01 Execution Plan

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio  
> **Status:** Plan only — **do not execute until explicit Phase 1 approval is granted.**

---

## Sprint 01 Goal
Establish a rock-solid, secure foundation for **Smart Interior Studio**: resolve repo config/security blockers, initialize the MongoDB data layer & indexes, ship the tested server-side pricing engine + core public/admin APIs, and deliver the end-to-end MVP customer flow (Homepage Hub → Property → Rooms → Product Configurator → Live Estimate).

---

## Day-by-Day Task Breakdown

### Day 1 — Repository & Architecture Validation
- **Tasks**:
  1. Consolidate `next.config.js` and `next.config.mjs` into a single `next.config.mjs` (preserving Cloudinary `remotePatterns`, `qualities: [75, 78, 80, 90, 95]`, caching headers, and adding security headers).
  2. Build centralized server-side RBAC helper `lib/admin-auth.ts` (`requireAdminSession`, `requireAdminRole`) using `better-auth` `auth.api.getSession({ headers })`.
  3. Add Studio roles (`CATALOGUE_MANAGER`, `SALES_MANAGER`) to `lib/db-types.ts`.
  4. Fix mobile sidebar closed class typo in `app/admin/layout.tsx` and wire session user display.
  5. Install approved test runner (`vitest`) if authorized by stakeholder.
- **Expected Files**: `next.config.mjs` (consolidate), `lib/admin-auth.ts` (new), `lib/db-types.ts` (modify), `app/admin/layout.tsx` (modify).
- **Acceptance Criteria**: `npx tsc --noEmit` passes; unauthenticated requests to protected admin helpers return `401/403`; single Next.js config loads cleanly.

### Day 2 — Database Model & Index Foundation
- **Tasks**:
  1. Create TypeScript interfaces for all 17 entities in `lib/interior/types.ts`.
  2. Create strict Zod schemas (with Mongo `ObjectId` regex validation and dimension constraints) in `lib/interior/schemas.ts`.
  3. Create idempotent index bootstrap script `scripts/init-interior-indexes.ts` covering all unique & compound indexes from `04-database-design.md`.
  4. Create typed MongoDB collection accessors & guest token hashing helpers (`lib/interior/db.ts`, `lib/interior/guest-token.ts`).
  5. Create an optional admin-approved seed script (`scripts/seed-interior-sample.ts`) for local/staging verification only (no hardcoded prices in frontend).
- **Dependencies**: Day 1 completed.
- **Acceptance Criteria**: Index script runs idempotently against MongoDB with 0 errors; guest token hash/verify unit tests pass.

### Day 3 — Backend Foundation & Live Pricing Engine
- **Tasks**:
  1. Implement pure server-side pricing engine in `lib/interior/pricing-engine.ts` supporting all 5 methods (`FIXED`, `PER_SQFT`, `PER_RFT`, `PER_UNIT`, `CUSTOM_QUOTE`), version resolution, and `"QUOTATION_REQUIRED"` fail-safe.
  2. Write comprehensive unit tests for the pricing engine (`tests/pricing-engine.test.ts`).
  3. Implement core public API routes:
     - `app/api/interior/rooms/route.ts`
     - `app/api/interior/products/route.ts` & `[id]/route.ts`
     - `app/api/interior/materials/route.ts`
     - `app/api/interior/projects/route.ts` & `[id]/route.ts`
     - `app/api/interior/estimates/route.ts`
     - `app/api/interior/quotations/route.ts`
  4. Implement audit logger helper (`lib/interior/audit.ts`) and first batch of Admin CRUD APIs (`/api/admin/interior/rooms`, `/products`, `/materials`, `/finishes`, `/pricing-versions`, `/pricing-rules`).
  5. Extend `proxy.ts` rate limiting to cover `/api/interior/projects` and `/api/interior/quotations`.
- **Dependencies**: Day 2 completed.
- **Acceptance Criteria**: All pricing unit tests pass; APIs reject manipulated client prices and invalid guest tokens; missing pricing rules always return `QUOTATION_REQUIRED`.

### Day 4 — Frontend Foundation & Studio Flow
- **Tasks**:
  1. Create `/interior-studio/layout.tsx` (`InteriorStudioLayout` + `InteriorProjectProvider` + `ProjectProgressIndicator`).
  2. Build `/interior-studio/page.tsx` (`InteriorHero`) and `/interior-studio/start/page.tsx` (guest resume/new).
  3. Build `/interior-studio/property/page.tsx` (`PropertySetup`, `PropertyTypeSelector`) and `/interior-studio/rooms/page.tsx` (`RoomSelector`, `RoomCard`).
  4. Build `/interior-studio/rooms/[roomId]/page.tsx` (`DesignGallery`, `ProductCard`) and `/interior-studio/designs/[productId]/page.tsx` (`ProductDetails`, `ProductConfigurator`, `MaterialSelector`, `FinishSelector`, `ColourSelector`).
  5. Build `/interior-studio/my-project/page.tsx`, `/estimate/page.tsx`, and `/quotation/page.tsx`.
  6. Build the homepage `components/smart-interior-hub.tsx` tabbed entry widget and add `Interior Studio` to `lib/site-config.ts`.
- **Dependencies**: Day 3 public APIs completed.
- **Acceptance Criteria**: Full guest journey works end-to-end on desktop (1440px) and mobile (390px) without login; page refresh preserves project via `HttpOnly` cookie; zero hardcoded prices in any frontend file.

### Day 5 — Admin Integration, Verification & Polish
- **Tasks**:
  1. Add **Smart Interior Studio** sidebar group to `app/admin/layout.tsx` and create Server Component RBAC layout `app/admin/interior/layout.tsx`.
  2. Ship Sprint 01 Admin screens: `/admin/interior` (overview), `/rooms`, `/products`, `/materials`, `/finishes`, `/pricing`, and `/enquiries`.
  3. End-to-end verification: Admin creates Room + Product + Approved Pricing Rule → Publishes Pricing Version → Guest configures product → Live estimate matches rule → Guest submits quotation → Frozen snapshot appears in Admin Enquiries.
  4. Run `npx tsc --noEmit`, `npm run lint`, pricing unit tests, and mobile/desktop Lighthouse/responsive check.
- **Dependencies**: Days 1–4 completed.
- **Acceptance Criteria**: Zero TypeScript or lint errors; historical quotation snapshot stays unchanged when admin publishes a newer pricing version; RBAC verified across all 3 admin roles.

---

## Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Scope size of 5-day Sprint 01 (full customer + admin UI) | Prioritize core catalogue + pricing admin pages in Sprint 01; defer Packages (`/admin/interior/packages`) and Floorplan Attachments to Sprint 02 if timeline tightens. |
| MongoDB Atlas DNS / connection flakiness (`lib/mongodb.ts`) | Validate `MONGODB_URI` connectivity on Day 1 before running index scripts. |
| Incomplete product pricing during rollout | Pricing engine strictly defaults to `"Quotation Required"` so partial catalogues never block launch or show fake prices. |
