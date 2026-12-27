# 06 — Live Pricing Engine Design

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio  
> **Core Principle:** Zero prices are ever hardcoded in frontend components or invented by the server. All authoritative calculations execute strictly on the backend against admin-approved, versioned MongoDB pricing rules.

---

## 1. Supported Pricing Methods

| Method (`pricingMethod`) | Quantity Source | Formula Basis |
|---|---|---|
| `FIXED` | `quantity` (default `1`, integer `≥ 1`) | Flat base rate × quantity |
| `PER_SQFT` | `areaSqft` (explicit or `lengthFt × heightFt` / `lengthFt × widthFt`) | `areaSqft × baseRate` |
| `PER_RFT` | `runningFt` (or `lengthFt`) | `runningFt × baseRate` |
| `PER_UNIT` | `quantity` (integer units, e.g. shutters/panels/seats) | `quantity × baseRate` |
| `CUSTOM_QUOTE` | N/A | Always returns `status: "QUOTATION_REQUIRED"` |

---

## 2. Authoritative Calculation Pipeline

Implemented as a pure, deterministic, unit-testable server module: `lib/interior/pricing-engine.ts`.

### Step A: Active Pricing Version Resolution
1. Query `interior_pricing_versions` for the single active document where `status === 'PUBLISHED'` and `effectiveFrom <= now` (and `effectiveTo === null || effectiveTo >= now`), sorted by `effectiveFrom: -1`.
2. If **no published version exists**, every item degrades safely to `status: "QUOTATION_REQUIRED"`.

### Step B: Rule Lookup & Incomplete Pricing Handling
1. Look up `interior_pricing_rules` by `{ pricingVersionId, productId, status: 'APPROVED', deletedAt: null }`.
2. **Fail-safe rule**: If no approved rule exists, OR `rule.pricingMethod === 'CUSTOM_QUOTE'`, OR `rule.baseRate <= 0`:
   - Mark item `status = 'QUOTATION_REQUIRED'`, `componentCost = null`.
   - Set project-level `hasCustomQuoteItems = true`.
   - Never fall back to guessed or hardcoded numbers.

### Step C: Dimension & Quantity Validation
1. Validate user-supplied dimensions against `product.dimensionConstraints` (`min/max` length, width, height, area) via Zod before computing.
2. Compute effective quantity (`Q`):
   - `FIXED` / `PER_UNIT`: `Q = Math.max(1, Math.floor(selection.quantity))`
   - `PER_SQFT`: `Q = dimensions.areaSqft ?? (dimensions.lengthFt * (dimensions.heightFt ?? dimensions.widthFt))`
   - `PER_RFT`: `Q = dimensions.runningFt ?? dimensions.lengthFt`
3. Round `Q` to 2 decimal places; reject `NaN`, `Infinity`, or `≤ 0` with `400 VALIDATION_ERROR`.

### Step D: Component Cost Calculation
Using integer minor units (paise) or rounded whole INR (`Math.round`) to eliminate floating-point drift:

```text
BaseSubtotal       = Q × rule.baseRate
EffectiveBase      = rule.minCharge ? Math.max(BaseSubtotal, rule.minCharge) : BaseSubtotal

MaterialAdjustment = computeAdjustment(material, EffectiveBase, Q)
FinishAdjustment   = computeAdjustment(finish,   EffectiveBase, Q)
OptionsTotal       = Σ (selectedOption.priceDelta)
RuleAdditional     = Σ (rule.additionalCharges[].amount)

ComponentCost      = EffectiveBase + MaterialAdjustment + FinishAdjustment + OptionsTotal + RuleAdditional
```

Where `computeAdjustment(item, base, qty)` supports:
- `FLAT`: `item.rateAdjustmentValue`
- `PER_UNIT`: `item.rateAdjustmentValue × qty`
- `PERCENTAGE`: `Math.round(base × (item.rateAdjustmentValue / 100))`

### Step E: Project-Level Totals
```text
Subtotal               = Σ (pricedItem.ComponentCost)
InstallationTotal      = Σ (pricedItem.installationCharge)  // per-rule or version default %
AdditionalChargesTotal = project-level fees (if configured in PricingVersion)
DiscountTotal          = rule discounts + package indicativeDiscountPercent (if applied)

EstimatedTotal         = Math.max(0, Subtotal + InstallationTotal + AdditionalChargesTotal - DiscountTotal)
```

---

## 3. Versioning, Recalculation & Historical Preservation

| Scenario | Behavior |
|---|---|
| Customer configures a product (`POST /api/interior/estimates`) | Calculates live against the currently `PUBLISHED` `PricingVersion`. |
| Customer edits a `DRAFT` project (`PATCH /api/interior/projects/:id`) | Recalculates all selections against the current `PUBLISHED` `PricingVersion` and updates `latestPricingSnapshot` + `lastPricingVersionId`. |
| Admin edits rates in a new `DRAFT` `PricingVersion` | Zero impact on live visitors until a `SUPER_ADMIN` publishes the version. |
| Admin publishes `v2026.02` (superseding `v2026.01`) | New estimates use `v2026.02`. Returning `DRAFT` projects display a non-blocking banner ("Rates updated to v2026.02 — estimate refreshed"). |
| Customer submits Quotation (`POST /api/interior/quotations`) | Freezes the entire itemized breakdown into `QuotationRequest.frozenEstimateSnapshot`. **Never recalculated automatically** — historical quotes remain 100% reproducible forever. |
