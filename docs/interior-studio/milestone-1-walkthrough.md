# Phase 1 — Milestone 1 Walkthrough: Security & Configuration Stabilisation

**Project:** Green & Young — Smart Interior Studio  
**Phase:** Phase 1 — Foundation & Core Implementation (Milestone 1 of 5)  
**Scope:** Security hardening and Next.js configuration stabilisation on the existing Green & Young repository. Zero Smart Interior Studio product/pricing/catalogue features were started.

---

## 1. Changed Files List

| File | Action | Purpose |
|---|---|---|
| `next.config.mjs` | Modified | Consolidated `images.qualities` from duplicate `next.config.js`, removed `typescript.ignoreBuildErrors: true`, and added baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Content-Security-Policy`). |
| `next.config.js` | Deleted | Removed duplicate Next.js config after migrating `images.qualities` into `next.config.mjs`. |
| `lib/db-types.ts` | Modified | Added `AdminRole` union including `SUPER_ADMIN`, `CATALOGUE_MANAGER`, `SALES_MANAGER`, and `ADMIN`. |
| `lib/admin-auth.ts` | Created | Server-only Better Auth session verification & RBAC module (`getVerifiedAdminSession`, `requireAdminSession`, `requireAdminRole`, `toAdminAuthErrorResponse`, role tier constants). |
| `app/api/upload/route.ts` | Modified | Secured with `requireAdminRole(CATALOGUE_ROLES)`, strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`), `10 MB` max size check, base64 data-URL & multipart validation, and server-controlled Cloudinary folder allowlist. |
| `app/api/estimate/route.ts` | Modified | Added strict Zod validation (`estimateRequestSchema`) with bounded strings/finite numbers, HTML-escaped all user fields in outgoing Resend emails, sanitized email subject against CR/LF header injection, and returned safe error messages. |
| `app/api/bookings/route.ts` | Modified | Protected `GET /api/bookings` (PII list) with `requireAdminRole(SALES_ROLES)` and bounded `limit` (`1..200`). Kept public `POST` intact. |
| `app/api/bookings/[id]/route.ts` | Modified | Protected `PATCH /api/bookings/[id]` with `requireAdminRole(SALES_ROLES)` and set `changedBy` from verified `admin.email` instead of trusting client input. |
| `app/api/appointments/route.ts` | Modified | Protected `GET /api/appointments` (PII list) with `requireAdminRole(SALES_ROLES)`. Kept public `POST` intact. |
| `app/api/appointments/[id]/route.ts` | Modified | Protected `PATCH /api/appointments/[id]` with `requireAdminRole(SALES_ROLES)`. |
| `app/admin/actions/appointments.ts` | Modified | Protected `updateAppointmentStatusAction` and `deleteAppointmentAction` with `requireAdminRole(SALES_ROLES)`. |
| `app/admin/actions/bookings.ts` | Modified | Protected `updateBookingStatusAction` and `deleteBookingAction` with `requireAdminRole(SALES_ROLES)` and recorded verified `admin.email` as `changedBy`. |
| `app/admin/actions/inquiries.ts` | Modified | Protected `markInquiryRead` and `deleteInquiry` with `requireAdminRole(SALES_ROLES)`. |
| `app/admin/actions/newsletter.ts` | Modified | Protected `toggleSubscriberActive` and `deleteSubscriber` with `requireAdminRole(SALES_ROLES)`. |
| `app/admin/actions/settings.ts` | Modified | Protected `updateSiteSettings` with `requireAdminRole(SUPER_ADMIN_ROLES)`. |
| `app/admin/actions/staff.ts` | Modified | Protected all 4 staff CRUD actions with `requireAdminRole(SUPER_ADMIN_ROLES)`. |
| `app/admin/actions/categories.ts` | Modified | Protected all 3 category CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/actions/beforeAfter.ts` | Modified | Protected all 4 before/after CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/actions/gallery.ts` | Modified | Protected all 4 gallery CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/actions/heroSlides.ts` | Modified | Protected `getHeroSlides`, `createHeroSlide`, `updateHeroSlide`, and `deleteHeroSlide` with `requireAdminRole(CATALOGUE_ROLES)`; kept public `trackHeroEvent` unauthenticated with strict input validation. |
| `app/admin/actions/lookbook.ts` | Modified | Protected all 3 lookbook CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/actions/packages.ts` | Modified | Protected all 4 package CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/actions/promotions.ts` | Modified | Protected all 4 promotion CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/actions/services.ts` | Modified | Protected all 3 service CRUD actions with `requireAdminRole(CATALOGUE_ROLES)`. |
| `app/admin/layout.tsx` | Modified | Fixed mobile sidebar closed-state class (`-translate-x-0` → `-translate-x-full lg:translate-x-0`) and replaced hardcoded `Administrator / Super Admin / SA` with live `useSessionContext()` user data + safe fallbacks. |
| `proxy.ts` | Modified | Extended best-effort in-memory rate limiting to `POST /api/estimate` (8/min) and `POST /api/upload` (20/min) alongside `/api/bookings` (5/min), redirected unauthenticated production `/admin` requests to `/auth`, and documented single-instance limitation. |

---

## 2. Configuration Report

- **Active Config**: Only `next.config.mjs` remains (`next.config.js` was deleted).
- **Migrated Settings**: Merged `images.qualities: [75, 78, 80, 90, 95]` from `next.config.js` into `next.config.mjs` while preserving `formats: ['image/avif', 'image/webp']`, `remotePatterns` (`res.cloudinary.com`, `images.unsplash.com`), `compress: true`, `poweredByHeader: false`, `allowedDevOrigins`, and immutable asset `Cache-Control` headers.
- **Type Checking Restored**: Removed `typescript: { ignoreBuildErrors: true }` from `next.config.mjs`.
- **Baseline Security Headers Added** on `/(.*)`:
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: SAMEORIGIN`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy` tailored for Next.js, GTM/GA4, Vercel Analytics, Cloudinary, Unsplash, and Google OAuth (`frame-ancestors 'self'`).

---

## 3. Security Report

- **Centralised Server-Side Auth (`lib/admin-auth.ts`)**: Uses `auth.api.getSession({ headers })` from Better Auth on the Node server — never trusts cookie presence, client user IDs, or client roles.
- **Role Tiers Enforced**:
  - `SUPER_ADMIN_ROLES` (`SUPER_ADMIN`, `ADMIN`): Site settings, staff management.
  - `CATALOGUE_ROLES` (`SUPER_ADMIN`, `ADMIN`, `CATALOGUE_MANAGER`): Categories, services, packages, hero slides, promotions, gallery, lookbook, before/after, and `/api/upload`.
  - `SALES_ROLES` (`SUPER_ADMIN`, `ADMIN`, `SALES_MANAGER`): Bookings (`GET`/`PATCH`/actions), appointments (`GET`/`PATCH`/actions), inquiries, newsletter.
- **Public Flows Preserved**: `POST /api/bookings`, `POST /api/appointments`, `POST /api/estimate`, `POST /api/contact`, `POST /api/newsletter`, `GET /api/categories`, `GET /api/packages`, and `trackHeroEvent` remain accessible to public visitors.
- **Rate Limiting**: `proxy.ts` provides best-effort per-instance in-memory rate limiting for `POST /api/bookings`, `POST /api/estimate`, and `POST /api/upload`. **Limitation**: Not distributed across multiple serverless containers; a shared Redis/Upstash store is recommended before high-traffic production scale.

---

## 4. Upload Report (`app/api/upload/route.ts`)

- **Authentication**: Requires verified Better Auth session with `CATALOGUE_ROLES` (`401` if unauthenticated, `403` if insufficient role).
- **Caller Compatibility**: Supports both `multipart/form-data` (used by `before-after-manager`, `gallery-manager`, `settings-manager`) and `application/json` base64 data URLs (used by `hero-slider-manager`, `lookbook-manager`, `package-create-form`, `package-edit-form`), preserving `{ url: secureUrl }`.
- **Accepted Formats**: `image/jpeg`, `image/png`, `image/webp` only (no existing admin workflow requires PDF).
- **Size Limit**: Strict `10 MB` (`10,485,760` bytes) checked before calling Cloudinary (`413` on oversize).
- **Folder Policy**: Client-supplied folder names are mapped through an explicit server-side allowlist (`before-after`, `gallery`, `hero-bg`, `hero-frame`, `portfolio`, `hero-packages`, `settings`, `general`) under `green-and-young/*`. Unknown paths are rejected with `400`.

---

## 5. Estimate API Report (`app/api/estimate/route.ts`)

- **Zod Validation**: Validates `fullName` (2–100 chars), `phone` (8–20 chars, phone regex), `email` (optional valid email, max 160), `propertyName` (max 150), `propertyType` (max 80), `location` (max 120), `notes` (max 1000), and optional finite positive `carpetAreaSqft` (max `100,000`).
- **HTML & Header Safety**: All user-provided strings are escaped via `escapeHtml()` before interpolating into the Resend HTML body, and email `subject` strips CR/LF characters and caps at 160 chars.
- **Contract Preserved**: Returns `{ success: true, leadId }` on success, `400` with safe field messages on invalid input, and generic `500` without leaking internal errors.

---

## 6. Verification Report (Updated after Final Hardening & QA)

| Check | Command | Result | Notes |
|---|---|---|---|
| TypeScript | `npx tsc --noEmit` | **PASS (`exit 0`)** | Zero type errors across entire repository with `ignoreBuildErrors` removed. |
| Repo `lint` script | `npm run lint` (`eslint .`) | **1 pre-existing error, 4 pre-existing warnings (`exit 1`)** | **0 errors / 0 warnings** in all Milestone 1 files. Only pre-existing error is `components/gallery.tsx:206` (`@next/next/no-html-link-for-pages`); 4 pre-existing warnings in `hero.tsx`, `market-intelligence.tsx`, `lib/mongodb.ts`. No rules disabled. |
| Production Build (Webpack) | `npx next build --webpack` | **PASS (`exit 0`)** | Compiled in `6.7s`, TypeScript passed in `6.1s` (with `ignoreBuildErrors` removed), generated `25/25` static pages + `ƒ Proxy (Middleware)`. |
| Production Build (Turbopack) | `npm run build` | **FAIL (`exit 1` — Windows env)** | Turbopack panics on Windows creating `.next\node_modules\mongodb-*` NTFS junction point (`os error 80`). |
| Live HTTP Headers & Guards (`next start` on `127.0.0.1:3011`) | Live HTTP probes | **PASS** | `GET /` (`200`) verified all 5 security headers + `X-Powered-By` stripped; `GET /admin` (`307` redirect to `/auth`); unauthenticated `GET/PATCH /api/bookings*`, `GET/PATCH /api/appointments*`, `POST /api/upload` all returned `401`; invalid `POST /api/estimate` & `POST /api/bookings` returned `400` without touching MongoDB. |

### Manual & Authenticated Browser Verification Status
- **Verified live (HTTP)**: Security headers, `X-Powered-By` removal, unauthenticated `/admin` redirect (`307`), unauthenticated admin APIs & upload rejection (`401`), invalid estimate/booking rejection (`400`).
- **NOT TESTED (requires live admin credentials & non-production DB/Cloudinary)**: Authenticated admin login/logout, insufficient-role `403`, valid Cloudinary upload, valid public booking/appointment/estimate DB writes (intentionally skipped to avoid mutating production MongoDB), interactive mobile/desktop browser sidebar & third-party CSP runtime checks (GTM/GA4/Vercel Analytics/Google OAuth).

---

## 7. Known Issues & Deferred Work

1. **Pre-existing ESLint findings**: `components/gallery.tsx:206` (`<a>` instead of `<Link>`) and 4 pre-existing warnings in `hero.tsx`, `market-intelligence.tsx`, and `lib/mongodb.ts` (left untouched to avoid out-of-scope edits and rule-disabling).
2. **Distributed Rate Limiting**: Current `proxy.ts` rate limiter is in-memory per instance; requires Redis/Upstash for multi-instance production guarantees.
3. **CSP `'unsafe-inline'` / `'unsafe-eval'`**: Required by Next.js hydration and inline GTM script; documented as an intentional exception until nonce-based CSP is introduced.
4. **Windows Turbopack Build**: `next build` (Turbopack) hits Windows NTFS junction error (`os error 80`) on `mongodb`; `npx next build --webpack` succeeds cleanly.

---

## 8. Dependency Report

- **Added**: None (`0` packages).
- **Removed**: None (`0` packages).
- **Updated**: None (`0` packages).

---

## 9. Diff Summary

- **26 files changed**, 1 file created (`lib/admin-auth.ts`), 1 duplicate config deleted (`next.config.js`), `+425 / -119` lines (excluding Phase 0 docs).
- **No commits or pushes** were performed (awaiting explicit approval).
