# Phase 2 — Catalogue Bootstrap & Asset Integration: Pre-Implementation Audit & Proposal

**Status:** Awaiting Explicit Approval (No schemas modified, no importer created/executed, no DB writes performed)

---

## 1. Repository Inspection Findings

1. **Image Schema Blockers (`lib/interior/schemas.ts` & `lib/interior/types.ts`):**
   - `imageMetadataSchema` and `createProductImageSchema` currently require:
     - `cloudinaryPublicId: z.string().trim().min(1).max(255)` (cannot be omitted without inventing fake Cloudinary IDs, which is prohibited).
     - `secureUrl: z.string().trim().url().max(500)` (rejects relative Next.js static paths such as `/images/interior-studio/rooms/living-room.webp`).
2. **Admin UI & API Gaps for Local Studio Assets:**
   - `/admin/interior/rooms` currently only supports Cloudinary uploads via `/api/upload`; it has no selector for `STUDIO_ROOM_COVER_ASSETS`.
   - `/admin/interior/products`, `/admin/interior/materials`, and `/admin/interior/finishes` do not yet have a Studio Asset Library picker.
   - No `POST /api/admin/interior/products/[id]/images` endpoint exists yet to attach `ProductImage` gallery records through the admin API.
3. **Database Environment Constraint:**
   - `.env` currently points to production MongoDB Atlas (`greenandyoung`).
   - No local MongoDB server is running on `127.0.0.1:27017` (`ECONNREFUSED`).
   - Production data must not be modified.

---

## 2. Proposed Minimal Compatible Changes (Awaiting Approval)

### A. Smallest Compatible Image Model Extension
Keep full backward compatibility with existing Cloudinary records while safely supporting local static assets under `/images/interior-studio/`:
- Add optional `storageProvider?: 'CLOUDINARY' | 'LOCAL_STATIC'` (defaults to `'CLOUDINARY'`).
- Add optional `staticAssetId?: string | null` (e.g., `ROOM-01`, `PROD-LR-01`, `MAT-01`, `FIN-01`).
- Make `cloudinaryPublicId` optional/nullable **only** when `storageProvider === 'LOCAL_STATIC'` (enforced via Zod `.superRefine`; still required for `'CLOUDINARY'`).
- Allow `secureUrl` to be either:
  - A valid `https://` URL (for `CLOUDINARY`), or
  - A strict allow-listed static path matching `/^\/images\/interior-studio\/[a-z0-9/-]+\.webp$/` (for `LOCAL_STATIC`).

### B. Admin Asset Picker & Product Image Route
- Add `POST /api/admin/interior/products/[id]/images` and `DELETE /api/admin/interior/products/[id]/images/[imageId]` (`CATALOGUE_ROLES` + append-only audit log).
- Add a reusable **Studio Asset Library Picker** in `/admin/interior/rooms`, `/admin/interior/products`, `/admin/interior/materials`, and `/admin/interior/finishes` backed by `lib/interior/client/studio-assets.ts`.

### C. Staging-Only Idempotent Bulk Bootstrap Importer (`scripts/bootstrap-interior-catalogue.ts`)
- **Dry-run by default** (`--dry-run` prints planned upserts; `--apply` executes).
- **Strict staging guard:** Requires `INTERIOR_ALLOW_BOOTSTRAP=true` and `MONGODB_STAGING_URI`, and hard-aborts if `NODE_ENV === 'production'` or if the URI matches the production database name/host.
- **Idempotent upserts by stable `slug`** (zero destructive deletes).
- **Records created (zero prices, zero pricing rules, zero pricing versions, zero inferred HEX codes):**
  - **8 Room Categories** (`living-room`, `modular-kitchen`, `master-bedroom`, `bedroom`, `wardrobe`, `dining-room`, `bathroom`, `pooja-room`) mapped to `ROOM-01`..`ROOM-08`.
  - **24 Product Design Concepts** (`isPublished: false` DRAFT, conceptual reference descriptions, linked primary `ProductImage` mapped to `PROD-LR-01`..`PROD-PR-03`).
  - **12 Materials** (`isActive: false` INACTIVE, mapped to `MAT-01`..`MAT-12`).
  - **12 Finishes** (`isActive: false` INACTIVE, mapped to `FIN-01`..`FIN-12`, `colourPalette: []` until admin configures approved HEX values).
