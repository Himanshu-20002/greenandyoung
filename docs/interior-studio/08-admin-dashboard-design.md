# 08 — Admin Dashboard Design

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio

---

## 1. Extending the Existing Admin Dashboard

- **Finding**: `app/admin/layout.tsx` already provides a complete dark/light luxury Admin shell with grouped sidebar navigation (`General`, `Experience Studio`, `Catalog`, `Operations`, `Marketing & CRM`), responsive drawer, and `@tanstack/react-table ^8.21.3` installed.
- **Decision**: **Extend `app/admin/layout.tsx`** by adding a dedicated **Smart Interior Studio** sidebar group under `/admin/interior/*` rather than building a separate admin app.
- **Required Prerequisites Before Adding Modules**:
  1. Convert admin route protection to a server-verified session/role check (not just cookie presence in `proxy.ts`).
  2. Replace the hardcoded `"Administrator / Super Admin"` header badge in `app/admin/layout.tsx` with the live `better-auth` session user's name and role.
  3. Fix the existing mobile sidebar toggle typo (`-translate-x-0` → `-translate-x-full` when closed) in `app/admin/layout.tsx`.

---

## 2. Proposed Admin Module Structure (`/admin/interior/*`)

| Route | Module | Core Capabilities |
|---|---|---|
| `/admin/interior` | **Overview** | KPI cards (published products, unpriced products warning, active guest projects, new quotation enquiries, active pricing version badge) + recent enquiries table. |
| `/admin/interior/rooms` | **Room Management** | Create/edit/reorder/soft-delete `RoomCategory`, upload cover image via hardened Cloudinary endpoint, set default dimension unit. |
| `/admin/interior/products` | **Product Catalogue & Design Gallery** | `@tanstack/react-table` listing with room/status/pricing filters; tabbed editor for details, multi-image gallery (`ProductImage` drag/sort order), compatible `Material`/`Finish` selectors, `ProductOption` add-ons, and dimension constraints. |
| `/admin/interior/materials` | **Material Management** | Manage core/surface/stone/hardware materials, swatch uploads, tiers, and rate adjustment rules (`FLAT`, `PER_UNIT`, `PERCENTAGE`). |
| `/admin/interior/finishes` | **Finish Management** | Manage finishes, compatible material mapping, interactive hex/swatch colour palette builder, and rate adjustments. |
| `/admin/interior/pricing` | **Pricing Management** | Versioned rate card workspace (`PricingVersion` lifecycle: `DRAFT → APPROVED → PUBLISHED`), bulk product rate editor (`PricingRule`), side-by-side version diff preview, and live dry-run calculator to test rules before publishing. |
| `/admin/interior/packages` | **Package Management** | Build turnkey `InteriorPackage` bundles (`2 BHK`, `3 BHK`, `4 BHK Villa`), assign `PackageInclusion` items, and configure indicative package discounts. |
| `/admin/interior/projects` | **Customer Projects** | Read-only inspector of guest `CustomerProject` workspaces (property dimensions, rooms, configured items, live estimate) to assist sales calls. |
| `/admin/interior/enquiries` | **Quotation Enquiries** | CRM pipeline (`NEW → CONTACTED → SITE_VISIT_SCHEDULED → QUOTED → WON / LOST`), immutable `frozenEstimateSnapshot` viewer, floorplan attachment viewer, assignee selector, and internal follow-up notes. |

---

## 3. Role-Based Access Control (RBAC) Matrix

Extend existing `Role` type in `lib/db-types.ts` (backed by `better-auth` `user.role`) with three Studio roles alongside `SUPER_ADMIN`:

| Capability | `SUPER_ADMIN` | `CATALOGUE_MANAGER` | `SALES_MANAGER` | `CUSTOMER` / Guest |
|---|:---:|:---:|:---:|:---:|
| View Studio Overview | Full | Catalogue KPIs | Sales KPIs | Denied |
| CRUD Rooms, Products, Images, Materials, Finishes, Packages | Full | Full | Read-Only | Denied |
| Create / Edit Draft `PricingRule` & `PricingVersion` | Full | Draft Only | Read-Only | Denied |
| Approve `PricingRule` & Publish `PricingVersion` | **Allowed** | Denied | Denied | Denied |
| View Customer Projects | Full | Denied | Full | Own Project (via token) |
| View & Update Quotation Enquiries (Status / Assignee) | Full | Denied | Full | Submit Only |
| Soft-Delete / Restore Records | Full | Catalogue Only | Denied | Denied |
| View `AuditLog` & Manage Admin Roles | **Allowed** | Denied | Denied | Denied |

- **Enforcement**: Centralized server helper `lib/admin-auth.ts` (`requireAdminRole(roles: Role[])`) called inside every `/api/admin/interior/*` route handler, every Admin Server Action, and an outer Server Component layout guard for `/admin/interior/layout.tsx`.
