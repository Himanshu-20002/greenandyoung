# 03 — Integration Strategy & Route Architecture

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio

---

## 1. Reusable Infrastructure (Do Not Duplicate)

| Existing Asset | How Smart Interior Studio Reuses It |
|---|---|
| `lib/mongodb.ts` (`getDb`, `db`) & `lib/db-helpers.ts` | Single MongoDB connection pool and `_id → id` serialization for all new `interior_*` collections. |
| `lib/auth.ts` & `components/session-provider.tsx` | Reuse `better-auth` for Admin login and extend role checks (Super Admin, Catalogue Manager, Sales Manager). Guests remain unauthenticated. |
| `lib/cloudinary.ts` | Reuse `uploadImage` (hardened with auth, MIME, and size guards) for product images, material swatches, and customer floorplan attachments under `green-and-young/interior-studio/*`. |
| `lib/emails.ts` (Resend) | Add quotation confirmation + admin notification email templates alongside existing inquiry emails. |
| `components/header.tsx` & `components/footer.tsx` | Reuse directly inside `/interior-studio` layout so the studio feels native to Green & Young. |
| `app/admin/layout.tsx` | Extend existing Admin sidebar with a new **Smart Interior Studio** navigation group instead of building a second admin portal. |
| `components/bottom-sheet-form.tsx` | Keep for quick site-wide consultations; link from the studio's "Talk to a Senior Designer" secondary action. |
| `app/globals.css` design tokens | Reuse `#FAF8F5`, `#F1E9E2`, `#1C1917`, `#C5A880`, `#8C6D3F`, and editorial serif/mono typography. |

---

## 2. Homepage Entry Integration — "Smart Interior Hub" Widget

Inspired by the user's reference concept (a clean, tabbed interactive hub card embedded directly on the homepage), we recommend adding a **Smart Interior Hub** section on `/` (placed right after `Services` or `BeforeAfter`) that acts as the high-converting entry point into `/interior-studio`:

- **Visual Treatment**: Warm ivory/white rounded workspace card (`bg-white border border-[#E7E3DC] rounded-3xl`) styled in Green & Young's champagne-brass & charcoal palette (no mismatched orange/blue colors).
- **Header Row**:
  - Eyebrow pill: `Green & Young Studio | Instant Estimate Engine`
  - Editorial serif title: `Smart Interior` + italic brass `Estimate Hub.`
  - Right-side 3-tab segmented switcher:
    1. **Instant Estimate** — Select Property Type + BHK + Area (sq.ft) → jumps straight into `/interior-studio/rooms` with a pre-created guest project.
    2. **Room Calculator** — Pick a single space (Modular Kitchen, Master Suite, Living Lounge, Wardrobe) + rough dimensions → jumps to `/interior-studio/rooms/[roomId]`.
    3. **Book 3D Survey** — Opens `openEstimateSheet()` or jumps to `/interior-studio/quotation`.
- **Quick Preset Pills**: e.g., `2 BHK · 1,100 sq.ft`, `3 BHK · 1,650 sq.ft`, `4 BHK Villa · 2,800 sq.ft` for one-click exploration.
- **Trust Micro-Badges**: `Admin-Verified Rates` · `No Login Required` · `10-Year Warranty`.
- **Top Navigation (`lib/site-config.ts`)**: Add `{ href: "/interior-studio", label: "Interior Studio" }` to `navLinks`.

---

## 3. Route Conflict Audit & Final Recommended Routes

### Conflict Check Against Existing Routes
Existing routes verified: `/`, `/about`, `/auth`, `/gallery`, `/gallery/[id]`, `/market-intelligence`, `/market-intelligence/[id]`, `/admin/*`, `/api/*`.
- `/interior-studio/*` — **Zero conflicts.**
- `/admin/interior/*` — **Zero conflicts** (existing admin sub-paths are `studio`, `catalog`, `bookings`, `appointments`, `people`, `marketing`).
- `/api/interior/*` — **Zero conflicts.**

### Recommended Customer-Facing Routes

| Route | Purpose | Rendering Strategy |
|---|---|---|
| `/interior-studio` | Studio landing page + quick-start hub + package highlights | Server Component (ISR 60s) |
| `/interior-studio/start` | Resume existing guest project (via token) or start fresh | Client-assisted redirect / entry |
| `/interior-studio/property` | Step 1: Property type, BHK, total carpet area (sq.ft), city/society | Client form + server persistence |
| `/interior-studio/rooms` | Step 2: Select rooms & enter optional per-room dimensions | Server catalog + Client state |
| `/interior-studio/rooms/[roomId]` | Step 3: Browse curated interior products/designs for a room | Server catalog + Client filters |
| `/interior-studio/designs/[productId]` | Step 4: Image-based configurator (materials, finishes, colours, dimensions, live server price) | Server product + Client configurator |
| `/interior-studio/my-project` | Step 5: Review all selected rooms & configured items, edit/remove | Client hydrated from guest project API |
| `/interior-studio/estimate` | Step 6: Full server-calculated itemized estimate breakdown + disclaimers | Server/API authoritative calculation |
| `/interior-studio/quotation` | Step 7: Submit formal quotation request + optional floorplan upload | Client form + `POST /api/interior/quotations` |

> **Simplification Note**: `/interior-studio/start` can be kept as a thin route that checks `localStorage` / cookie for an active guest project token and offers "Continue My Project" vs "Start New Project", forwarding to `/interior-studio/property`.

### Recommended Admin Routes

| Route | Purpose |
|---|---|
| `/admin/interior` | Studio KPI overview (active projects, quotations, catalogue health) |
| `/admin/interior/rooms` | CRUD for Room Categories |
| `/admin/interior/products` | CRUD for Products, images, compatible materials/finishes, options |
| `/admin/interior/materials` | CRUD for Materials & swatch images |
| `/admin/interior/finishes` | CRUD for Finishes & colour variants |
| `/admin/interior/pricing` | Versioned Pricing Rules manager + approval/publish workflow |
| `/admin/interior/packages` | Curated Interior Packages & Package Inclusions |
| `/admin/interior/projects` | Inspect guest Customer Projects & selected configurations |
| `/admin/interior/enquiries` | Quotation Request pipeline, status updates, PDF/email follow-up |

---

## 4. Missing Functionality Needed for Integration

- Server-side `requireAdminRole(allowedRoles)` guard for all `/admin/interior` and `/api/admin/interior/*` endpoints.
- Consolidated single `next.config.mjs` (removing duplicate `next.config.js`).
- Guest project token utility (`crypto.randomBytes(32).toString('hex')` + HMAC or opaque token stored in `HttpOnly` cookie + `localStorage` backup).
