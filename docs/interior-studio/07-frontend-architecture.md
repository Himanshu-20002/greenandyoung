# 07 — Frontend Architecture

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio  
> **Status:** Architectural proposal only — no components implemented in Phase 0.

---

## 1. Visual Alignment & Homepage Entry Hub

- **Design System Continuity**: Built strictly on existing `app/globals.css` tokens (`#FAF8F5` warm ivory canvas, `#F1E9E2` champagne linen bands, `#FFFFFF` cards, `#E7E3DC` borders, `#1C1917` charcoal ink, `#C5A880` / `#8C6D3F` antique brass, `font-serif` display + `Geist` sans + `font-mono` eyebrows).
- **Homepage Entry Widget (`components/smart-interior-hub.tsx`)**:
  - Inspired by the multi-tab hub concept: a clean rounded white workspace card embedded on `/` with 3 tabs (**Instant Estimate** · **Room Calculator** · **Book 3D Survey**), quick BHK/sq.ft preset chips (`2 BHK · 1,100 sq.ft`, `3 BHK · 1,650 sq.ft`, `4 BHK Villa · 2,800 sq.ft`), and a primary CTA that creates a guest project (`POST /api/interior/projects`) and routes directly into `/interior-studio/rooms`.

---

## 2. Proposed Component Architecture (`components/interior-studio/`)

| Component | Type | Responsibility |
|---|---|---|
| `InteriorStudioLayout` | Server + Client shell | Wraps `/interior-studio/*` with existing `<Header />`, `<Footer />`, `<ProjectProgressIndicator />`, and sticky live-estimate summary bar on mobile/desktop. |
| `InteriorHero` | Server Component | Editorial luxury hero for `/interior-studio` introducing the 4-step estimator flow + quick-start presets. |
| `ProjectProgressIndicator` | Client Component | 5-step horizontal progress rail (`Property → Rooms → Designs → My Project → Quotation`) with completed/active states and direct back-navigation. |
| `PropertySetup` | Client Component | `react-hook-form` + `zodResolver` form for property type, BHK, carpet area (sq.ft), city, and society name. |
| `PropertyTypeSelector` | Client Component | Accessible radio-card grid (`Apartment`, `Villa`, `Penthouse`, `Independent Floor`, `Office`) using Lucide icons. |
| `RoomSelector` | Client Component | Multi-select room grid with quantity controls (e.g., 2 Bedrooms, 1 Kitchen) and optional per-room `L × W` dimension inputs. |
| `RoomCard` | Client Component | Individual room card with cover image, product count badge, selected-items counter, and quick "Explore Designs" action. |
| `DesignGallery` | Client Component | Filterable, searchable grid of `ProductCard`s for `/interior-studio/rooms/[roomId]` with category/tier filters and empty state. |
| `ProductCard` | Client Component | Displays primary `next/image`, pricing method badge, indicative rate (or `"Quotation Required"`), and "Configure" CTA. |
| `ProductDetails` | Server + Client | Split layout on `/interior-studio/designs/[productId]` showing multi-image gallery, specifications, warranty/lead time, and `<ProductConfigurator />`. |
| `ProductConfigurator` | Client Component | Interactive configurator orchestrating material, finish, colour, add-on options, dimension inputs, and debounced (`300ms`) calls to `POST /api/interior/estimates`. |
| `MaterialSelector` | Client Component | Swatch-based material picker filtered to `product.allowedMaterialIds`; displays tier badge and compatibility status. |
| `FinishSelector` | Client Component | Filtered dynamically by selected material (`finish.compatibleMaterialIds`) so incompatible combinations cannot be selected. |
| `ColourSelector` | Client Component | Circular hex/swatch palette from the active `Finish.colourPalette` with active ring and accessible label. |
| `ProjectSummary` | Client Component | Grouped room-by-room review of all configured items on `/interior-studio/my-project` with inline edit, quantity adjust, and delete actions. |
| `EstimateBreakdown` | Client Component | Authoritative itemized cost table (base, material, finish, options, installation, discounts, indicative range, `"Quotation Required"` callout, and legal disclaimer). |
| `QuotationForm` | Client Component | `react-hook-form` + `zod` form (name, phone, email, preferred contact, move-in timeline, optional floorplan upload) submitting to `POST /api/interior/quotations`. |

---

## 3. State Management & Guest Persistence Strategy

- **No Redux / Zustand Needed**: Use a lightweight React Context (`InteriorProjectProvider` scoped only to `/interior-studio/layout.tsx`) backed by the server (`GET/PATCH /api/interior/projects/:id`).
- **Guest Persistence**:
  - Server issues an `HttpOnly` cookie (`gy_studio_token`) on `POST /api/interior/projects`.
  - Store non-sensitive `{ projectId, projectCode }` in `localStorage` so returning visitors on `/interior-studio/start` can resume seamlessly across refreshes without logging in.
- **UX States**:
  - **Loading**: Branded ivory pulse skeletons (`bg-[#F1E9E2] animate-pulse`) matching `app/page.tsx` loading conventions; inline spinner on live price badge during `300ms` debounced estimate calls.
  - **Empty States**: Clear guidance cards when a room has 0 published products or when `My Project` has 0 selections (with direct CTA back to Rooms).
  - **API Error Handling**: Non-blocking inline error banners with "Retry" button; preserves form inputs on network failure; never displays stale prices if an estimate call fails.
- **Image Optimization**:
  - Use `next/image` with responsive `sizes`, `quality={78}`, `loading="lazy"` below the fold, and Cloudinary `f_auto,q_auto` transforms (`res.cloudinary.com` whitelisted in consolidated `next.config.mjs`).
- **Responsive Design**:
  - Mobile-first single-column configurator with a sticky bottom bar showing live indicative price + "Add to Project" CTA; 12-column split view (`lg:col-span-7` gallery / `lg:col-span-5` sticky configurator) on desktop.
