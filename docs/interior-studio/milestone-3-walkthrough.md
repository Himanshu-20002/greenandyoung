# Phase 1 — Milestone 3 Walkthrough: Live Pricing Engine

**Project:** Green & Young — Smart Interior Studio  
**Phase:** Phase 1 — Foundation & Core Implementation (Milestone 3 of 5)  
**Scope:** Pure, deterministic, server-only integer-paise pricing engine (`lib/interior/pricing-engine.ts`) and dependency-free verification suite (`scripts/verify-pricing-engine.ts`). Zero HTTP routes, UI pages, admin screens, or DB writes were implemented.

---

## 1. Changed Files List

| File | Action | Purpose |
|---|---|---|
| `lib/interior/pricing-engine.ts` | Created | Pure, deterministic server-only calculation engine: effective published version resolver (with overlap detection), approved rule resolver, dimension & quantity validation, integer-paise arithmetic, material/finish/installation adjustments, option/material/finish compatibility validation, and itemized project output contract. |
| `scripts/verify-pricing-engine.ts` | Created | Dependency-free deterministic test suite (16 test groups using fixed dates, zero I/O) verifying all 5 pricing methods, version/rule edge cases, dimension & security rejections, adjustments, and rounding boundaries. |
| `lib/interior/types.ts` | Modified | Changed `import type { Role } from '@/lib/db-types'` to relative `'../db-types'` so pure domain types compile cleanly under standalone Node/tsc test runs as well as Next.js. |

---

## 2. Schema Reconciliation & Mapping Report

| Phase 0 Pricing Concept | Actual Milestone 2 Field / Type (`lib/interior/types.ts`) | Engine Interpretation |
|---|---|---|
| Base rate (`baseRate`) | `PricingRuleDoc.ratePaise: number \| null` | Integer paise per pricing unit (`null` or `<= 0` → `QUOTATION_REQUIRED`). |
| Minimum charge (`minCharge`) | `PricingRuleDoc.minChargePaise?: number \| null` | Integer paise floor applied once to `baseSubtotalPaise` before adjustments. |
| Material adjustment | `PricingRuleDoc.materialAdjustments?: Record<string, PricingAdjustmentMeta> \| null` | Keyed by `materialId`; supports `FLAT` (paise), `PER_UNIT` (paise × qty), `PERCENTAGE` (% of `effectiveBasePaise`). |
| Finish adjustment | `PricingRuleDoc.finishAdjustments?: Record<string, PricingAdjustmentMeta> \| null` | Keyed by `finishId`; supports `FLAT` (paise), `PER_UNIT` (paise × qty), `PERCENTAGE` (% of `effectiveBasePaise`). |
| Installation | `PricingRuleDoc.installationAdjustment?: PricingAdjustmentMeta \| null` | Rule-level `FLAT`, `PER_UNIT`, or `PERCENTAGE` (% of `componentCostPaise`). No version-level `defaultInstallationPercent` in Milestone 2. |
| Option delta (`priceDelta`) | **Not present** on `ProductOptionDoc` or `PricingRuleDoc` | Options are strictly validated (existence, active, belongs to product, material/finish compatibility) and contribute `0` paise until an option-pricing field is approved. |
| Additional charges | **Not present** on `PricingRuleDoc` / `PricingVersionDoc` | Returns `additionalChargesPaise: 0` (no invented fields). |
| Discount (`discountPercent`) | **Not present** on `PricingRuleDoc` / `InteriorPackageDoc` | Returns `discountPaise: 0` (no invented promotion rules). |
| GST / Tax (`gstPercent`) | **Not present** on `PricingVersionDoc`; tax-inclusive vs. exclusive policy unconfirmed | Reported explicitly as `taxPolicyStatus: 'NOT_CONFIGURED'`; never guessed. |

---

## 3. Pricing Methods Report

| Method | Quantity Source | Formula Basis |
|---|---|---|
| `FIXED` | Integer `quantity` (`>= 1`, defaults to `1`) | `quantity × ratePaise` |
| `PER_SQFT` | `areaSqft` when provided; else `lengthFt × (heightFt ?? widthFt)`, rounded half-up to 2 decimals | `effectiveQuantity × ratePaise` |
| `PER_RFT` | `runningFt ?? lengthFt`, rounded half-up to 2 decimals | `effectiveQuantity × ratePaise` |
| `PER_UNIT` | Integer `quantity` (`>= 1`, defaults to `1`) | `quantity × ratePaise` |
| `CUSTOM_QUOTE` | N/A | Always returns `status: 'QUOTATION_REQUIRED'`, `componentCostPaise: null` |

---

## 4. Version & Rule Resolution Report

- `resolveEffectivePricingVersion(versions, now)` accepts an explicit `Date` (never wall-clock time):
  - Filters `status === 'PUBLISHED'`, `effectiveFrom <= now`, and `effectiveTo == null || effectiveTo >= now`.
  - Ignores `DRAFT`, `APPROVED`-only, `SUPERSEDED`, future, and expired versions.
  - **Overlap detection**: If `> 1` published versions are active simultaneously, returns `status: 'AMBIGUOUS_OVERLAP'` and `version: null` (degrades safely to `QUOTATION_REQUIRED` rather than picking a potentially wrong rate card).
- `resolveApprovedPricingRule(rules, pricingVersionId, product)`:
  - Requires exact match on `pricingVersionId`, `productId`, `status === 'APPROVED'`, `deletedAt == null`, `rule.pricingMethod === product.pricingMethod`, and integer `ratePaise > 0`.
  - Any missing, draft, mismatched, or invalid rule degrades that line to `QUOTATION_REQUIRED` with `componentCostPaise: null`.

---

## 5. Adjustments & Compatibility Report

- **Materials & Finishes**: Validated against `product.allowedMaterialIds`, `product.allowedFinishIds`, active flags, and `Finish.compatibleMaterialIds` (single source of truth). Supports `FLAT`, `PER_UNIT`, and `PERCENTAGE` (`0..500%` of `effectiveBasePaise`).
- **Options**: Validated for existence, `isActive`, `productId` ownership, and `allowedMaterialIds` / `allowedFinishIds`; contributes `0` paise until option-delta schema is approved.
- **Minimum Charge**: Applied once to `baseSubtotalPaise` before material/finish/installation adjustments.
- **Installation**: Rule-level `FLAT`, `PER_UNIT`, or `PERCENTAGE` of `componentCostPaise`.
- **Additional Charges / Discounts / GST**: Explicitly `0` / `NOT_CONFIGURED` until schema & commercial policies are approved.

---

## 6. Money Precision & Rounding Report

- All monetary inputs and outputs are **integer paise** (`1 INR = 100 paise`).
- **Rounding Policy**: Deterministic **round-half-up** (`Math.floor(x + 0.5 + 1e-12)`) for both 2-decimal measurement quantities (`roundHalfUpTo2Decimals`) and integer paise (`roundHalfUpPaise`).
- Fractional quantities are scaled to integers (`Math.round(qty * 100) * ratePaise / 100`) before rounding to avoid IEEE-754 accumulation drift.
- Final `estimatedTotalPaise` is clamped with `Math.max(0, rawTotal)` and set to `null` when `status === 'QUOTATION_REQUIRED'`.

---

## 7. Output Contract Report

- **Line-item (`LineItemEstimateResult`)**: `selectionId`, `productId`, `productName`, `pricingVersionId`, `pricingVersionNumber`, `pricingMethod`, `status` (`PRICED | QUOTATION_REQUIRED`), `effectiveQuantity`, `unitLabel`, `ratePaise`, `baseSubtotalPaise`, `minChargeAppliedPaise`, `effectiveBasePaise`, `materialAdjustmentPaise`, `finishAdjustmentPaise`, `optionsAdjustmentPaise`, `additionalChargesPaise`, `installationChargePaise`, `discountPaise`, `componentCostPaise`, safe `notes[]`.
- **Project (`ProjectEstimateResult`)**: `currency` (`INR`), `pricingVersionId`, `pricingVersionNumber`, `calculatedAt` (ISO), `status` (`COMPLETE | PARTIAL | QUOTATION_REQUIRED`), `isPartial`, `hasCustomQuoteItems`, `lineItems[]`, `subtotalPaise`, `installationTotalPaise`, `additionalChargesTotalPaise`, `discountTotalPaise`, `estimatedTotalPaise`, `taxPolicyStatus: 'NOT_CONFIGURED'`, `disclaimer`.
- Zero admin approval metadata (`approvedBy`, `publishedBy`, internal `notes`) exposed.

---

## 8. Test & Verification Report

| Check | Command | Result |
|---|---|---|
| Deterministic Pricing Suite (16 test groups) | Compiled to scratch & ran `scripts/verify-pricing-engine.ts` | **PASS (`16/16`, `exit 0`)** |
| TypeScript | `npx tsc --noEmit` | **PASS (`exit 0`)** |
| ESLint (Milestone 3 files) | `npx eslint lib/interior/pricing-engine.ts scripts/verify-pricing-engine.ts` | **PASS (`exit 0`, 0 errors, 0 warnings)** |
| Production Build (Webpack) | `npx next build --webpack` | **PASS (`exit 0`)** |

---

## 9. Known Issues & Commercial Decisions Needed Before Milestone 4

1. **Option Pricing Schema**: Approve adding `priceDeltaPaise?: number | null` on `ProductOptionDoc` (or `optionAdjustments` on `PricingRuleDoc`) if options should modify prices.
2. **Additional Charges & Discounts**: Confirm whether `PricingRuleDoc` should add `additionalCharges?: Array<{ label: string; amountPaise: number }>` and `discountPercent?: number`.
3. **GST Policy**: Confirm whether stored `ratePaise` values are GST-exclusive or GST-inclusive and whether `PricingVersionDoc` should include `gstPercent`.
4. **Vitest Installation**: No test runner is installed yet; the dependency-free script verified all 16 test groups cleanly.

---

## 10. Dependency Report

- **Added**: None (`0` packages).
- **Removed**: None (`0` packages).
- **Updated**: None (`0` packages).

---

## 11. Safety Confirmations

- **No production database was accessed or modified** (the pricing engine is 100% pure with zero DB/network I/O).
- **No commits or pushes were made.**

---

## 12. Diff Summary

- **2 new files** (`lib/interior/pricing-engine.ts`, `scripts/verify-pricing-engine.ts`), **1 one-line import adjustment** (`lib/interior/types.ts`), and this walkthrough (`docs/interior-studio/milestone-3-walkthrough.md`). Zero existing website routes, APIs, or schemas modified.
