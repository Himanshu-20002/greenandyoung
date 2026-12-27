# 02 — Current Architecture

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio

---

## 1. Existing Rendering & Routing Architecture

- **Router**: Next.js 16 App Router (`app/`).
- **Homepage (`app/page.tsx`)**:
  - Async Server Component with ISR (`export const revalidate = 60`).
  - Fetches MongoDB collections (`hero_slides`, `gallery_images`, `before_after_images`) via `lib/db-queries.ts` with static fallback arrays if MongoDB is empty or unreachable.
  - Dynamically imports below-the-fold sections via `next/dynamic` (`ssr: true`) wrapped in `<ErrorBoundary>` and `.section-render-optimize` (`content-visibility: auto`).
- **Root Layout (`app/layout.tsx`)**:
  - Loads `Geist` (`--font-geist-sans`) via `next/font/google`.
  - Wraps app in `<SessionProvider>` (client context for `better-auth`), `<Analytics />`, and `<AnalyticsTracker />`.
  - Injects GTM script and `HomeAndConstructionBusiness` JSON-LD structured data.
- **Request Proxy (`proxy.ts`)**:
  - Next.js 16 convention replacing `middleware.ts`.
  - Matcher: `['/admin/:path*', '/api/bookings']`.
  - Runs an in-memory per-instance rate limiter (5 req/min/IP on `POST /api/bookings`) and checks only for the *presence* of `better-auth.session_token` cookie on `/admin/*` in `production`.

---

## 2. Existing Data & Persistence Architecture

- **Connection (`lib/mongodb.ts`)**:
  - Uses `MongoClient` singleton cached on `global._mongoClient` in development.
  - Pool settings: `maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`.
  - Connects to `MONGODB_URI || DATABASE_URL || 'mongodb://127.0.0.1:27017/greenandyoung'`, DB name `MONGODB_DB || 'greenandyoung'`.
  - Exports both synchronous `db` and async `getDb()` (with local fallback on failure).
- **Serialization (`lib/db-helpers.ts`)**:
  - `normalizeDoc` / `normalizeDocs`: converts `_id: ObjectId` → `id: string` for React Server-to-Client serialization.
  - `toObjectId(id)`: safely casts valid 24-hex strings to `ObjectId`.
- **Current Collections Observed**:
  - `hero_slides`, `gallery_images`, `before_after_images`, `categories`, `packages`, `services`, `inquiries`, `bookings`, `appointments`, `newsletter`, `settings`, plus `better-auth` collections (`user`, `session`, `account`, `verification`).

---

## 3. Existing Backend & API Patterns

Two patterns coexist in the repo:

1. **REST Route Handlers (`app/api/**/route.ts`)**:
   - Used by public forms (`/api/contact`, `/api/estimate`, `/api/bookings`, `/api/appointments`, `/api/newsletter`), public catalog reads (`/api/categories`, `/api/packages`), auth (`/api/auth/[...better-auth]`), and media uploads (`/api/upload`).
   - Return `NextResponse.json(...)` with HTTP status codes (`200`, `400`, `429`, `500`).
   - Inconsistent validation: `/api/contact` uses `zod` (`safeParse`), while `/api/estimate` and `/api/upload` perform manual checks.
2. **Next.js Server Actions (`app/admin/actions/*.ts`)**:
   - Used by Admin CRUD pages (`categories`, `packages`, `services`, `gallery`, `heroSlides`, `beforeAfter`, `lookbook`, `promotions`, `inquiries`, `bookings`, `appointments`, `newsletter`, `staff`, `settings`).
   - Return `{ success: boolean, ... }` and call `revalidatePath(...)`.

---

## 4. Existing Authentication & Session Flow

- **Server (`lib/auth.ts`)**: `betterAuth` with `mongodbAdapter(db)`, `emailAndPassword.enabled: true`, Google OAuth provider, and custom `user.role` field (default `"CUSTOMER"`, `input: false`).
- **Client (`lib/auth-client.ts`)**: `createAuthClient` consumed by `components/session-provider.tsx`.
- **Defined Roles (`lib/db-types.ts`)**: `'SUPER_ADMIN' | 'ADMIN' | 'DESIGNER' | 'PROJECT_ENGINEER' | 'CUSTOMER'`.
- **Gap**: Role checks are not enforced in `proxy.ts`, `app/admin/layout.tsx`, `app/admin/actions/*`, or `app/api/upload/route.ts`.

---

## 5. Existing Media & Notification Services

- **Cloudinary (`lib/cloudinary.ts` + `app/api/upload/route.ts`)**:
  - Accepts base64/data-URI string, uploads with `fetch_format: 'auto'`, `quality: 'auto'`, max `1600x1600`, returns `secure_url`.
- **Email (`lib/emails.ts`)**:
  - Resend SDK sending HTML notifications to `ADMIN_EMAIL || 'info@greenandyoung.in'`.
- **Zapier (`lib/zapier.ts`)**: Present in `lib/` (exact webhook usage for new modules: **UNKNOWN** until inspected in Phase 1).

---

## 6. Existing Design System

- **Light Luxury Public Palette (`app/globals.css`)**:
  - `--background`: `#FAF8F5` (Warm Ivory)
  - `--foreground`: `#1C1917` (Deep Charcoal)
  - `--card`: `#FFFFFF`
  - `--border`: `#E7E3DC`
  - `--muted`: `#F4F0EA`, `--muted-foreground`: `#78716C`
  - `--accent` / `--secondary`: `#C5A880` (Champagne Brass), paired with `#DFBA73`, `#B59250`, `#8C6D3F`, and warm linen `#F1E9E2`.
- **Dark Luxury Admin Palette (`.dark`)**:
  - `--background`: `#0D0C0B`, `--card`: `#151413`, `--accent`: `#D4AF37`, `--border`: `#2A2724`.
- **Typography**:
  - Editorial serif headings (`font-serif font-light` + italic gold accents) paired with `Geist` sans (`--font-geist-sans`) and monospace eyebrows (`font-mono uppercase tracking-[0.26em]`).
