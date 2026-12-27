# Phase 2 — Catalogue Bootstrap & Asset Integration Report

**Date:** 2026-12-27  
**Status:** Code & Dry-Run Complete (Awaiting Staging MongoDB URI to Execute `--apply`)

---

## 1. Image Model & Schema Changes (Approved Minimal Extension)

- Added `IMAGE_STORAGE_PROVIDERS = ['CLOUDINARY', 'LOCAL_STATIC']` in `lib/interior/constants.ts`.
- Extended `ImageMetadata` and `ProductImageDoc` in `lib/interior/types.ts` and `lib/interior/schemas.ts`:
  - `storageProvider?: 'CLOUDINARY' | 'LOCAL_STATIC'` (defaults to `'CLOUDINARY'` for full backward compatibility).
  - `staticAssetId?: string | null` (e.g., `ROOM-01`, `PROD-LR-01`, `MAT-01`, `FIN-01`).
  - `cloudinaryPublicId?: string | null` is optional when `storageProvider === 'LOCAL_STATIC'` and strictly required when `storageProvider === 'CLOUDINARY'` (enforced via `.superRefine`). Zero fake Cloudinary IDs are ever invented.
  - `secureUrl` accepts either a valid `https://` URL or a strictly allow-listed relative path matching `/^\/images\/interior-studio\/[a-z0-9/-]+\.webp$/`.

---

## 2. Files Created & Modified

### Created
- `app/api/admin/interior/products/[id]/images/route.ts` — `GET, POST` product gallery images (`CATALOGUE_ROLES` + audit log).
- `app/api/admin/interior/products/[id]/images/[imageId]/route.ts` — `DELETE` soft-delete product image (`CATALOGUE_ROLES` + audit log).
- `components/admin/studio-asset-picker.tsx` — Reusable visual picker for verified local WebP assets in `lib/interior/client/studio-assets.ts`.
- `lib/interior/bootstrap-catalogue-data.ts` — Starter dataset mapping all 8 rooms, 24 draft products (+ 24 primary images), 12 inactive materials, and 12 inactive finishes to exact manifest assets.
- `scripts/bootstrap-interior-catalogue.ts` — Staging-only idempotent bootstrapper (`--dry-run` default; `--apply` guarded by `INTERIOR_ALLOW_BOOTSTRAP=true`, `MONGODB_STAGING_URI`, non-production check, and production Atlas host block).
- `docs/interior-studio/phase-2-catalogue-bootstrap-proposal.md` — Pre-implementation audit & approval proposal.

### Modified
- `lib/interior/constants.ts`, `lib/interior/types.ts`, `lib/interior/schemas.ts` — Minimal `LOCAL_STATIC` image extension.
- `lib/interior/repositories/products.ts` — Persist `storageProvider`/`staticAssetId` on `createProductImage` + added `softDeleteProductImage`.
- `app/api/interior/products/route.ts`, `app/api/interior/products/[id]/route.ts`, `lib/interior/client/types.ts`, `lib/interior/client/api.ts` — Propagate `storageProvider` & `staticAssetId` cleanly + added `adminAddProductImage`.
- `app/admin/interior/rooms/page.tsx`, `app/admin/interior/products/page.tsx`, `app/admin/interior/materials/page.tsx`, `app/admin/interior/finishes/page.tsx` — Wired `StudioAssetPicker` (leaving finish HEX palettes strictly manual).

---

## 3. Starter Catalogue Record Counts (Validated in `--dry-run`)

| Entity | Count | Initial State | Asset Mapping |
|---|---:|---|---|
| Room Categories | 8 | Active (`isActive: true`) | `ROOM-01` .. `ROOM-08` |
| Product Design Concepts | 24 (3 per room) | **DRAFT** (`isPublished: false`, `isFeatured: false`) | `PROD-LR-01` .. `PROD-PR-03` |
| Primary Product Images | 24 | `storageProvider: 'LOCAL_STATIC'`, `isPrimary: true` | 1:1 with the 24 products |
| Materials | 12 | **INACTIVE** (`isActive: false`) | `MAT-01` .. `MAT-12` |
| Finishes | 12 | **INACTIVE** (`isActive: false`, `colourPalette: []`) | `FIN-01` .. `FIN-12` (zero inferred HEX) |
| Pricing Versions / Rules | 0 | Strictly excluded | — |

---

## 4. Database Environment & Verification Results

- **Database Environment Used:** None (dry-run only — zero database connections; production MongoDB Atlas was NOT touched).
- **Catalogue Bootstrapper (`--dry-run`):** **PASS** (`DRY_RUN_PASSED: All 80 catalogue/image records validated against Zod schemas and verified on disk.`)
- **`npx tsc --noEmit`:** **PASS** (`0` errors)
- **`npx eslint` (Phase 2 scope):** **PASS** (`0` errors, `0` warnings)
- **`npx next build --webpack`:** **PASS** (`57/57` pages + all `/api/admin/interior/products/[id]/images*` routes compiled cleanly)
- **Live Staging API & UI Population Verification:** **PENDING STAGING DB** — once you supply `MONGODB_STAGING_URI`, run:
  ```powershell
  $env:INTERIOR_ALLOW_BOOTSTRAP="true"
  $env:MONGODB_STAGING_URI="<your-staging-uri>"
  node <compiled-bootstrapper> --apply
  ```

---

## 5. Remaining Catalogue & Commercial Approvals Before Launch

1. Provision staging MongoDB URI and execute `--apply` + verify `/api/interior/rooms` (8 active rooms) and `/api/interior/products` (0 draft products leaked publicly).
2. Review and activate approved materials & finishes, enter official HEX colour palettes for each finish, and configure `compatibleMaterialIds`.
3. Map allowed materials/finishes and dimension constraints onto approved products, then toggle `isPublished: true`.
4. Author and publish an approved `PricingVersion` + `PricingRule` rate card via `/admin/interior/pricing` (Super Admin only).
5. Confirm commercial policies (GST/tax treatment, option pricing deltas, private Cloudinary floorplan delivery).
