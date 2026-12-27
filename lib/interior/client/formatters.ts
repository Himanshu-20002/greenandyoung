import type {
  BhkConfig,
  PricingMethod,
  PropertyType,
  QuotationStatus,
} from '@/lib/interior/constants'

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/**
 * Formats integer paise from the server into human-readable INR.
 * Never invents a price when paise is null or undefined.
 */
export function formatPaiseToInr(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) {
    return 'Quotation Required'
  }
  return inrFormatter.format(paise / 100)
}

/**
 * Converts a rupee input string/number from an admin form into integer paise.
 * Returns null if blank or invalid.
 */
export function parseRupeesToPaise(input: string): number | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0) return null
  return Math.round(num * 100)
}

export function formatPaiseForInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) return ''
  return (paise / 100).toString()
}

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: 'Apartment',
  VILLA: 'Villa',
  PENTHOUSE: 'Penthouse',
  INDEPENDENT_FLOOR: 'Independent Floor',
  OFFICE: 'Office',
}

export const BHK_CONFIG_LABELS: Record<BhkConfig, string> = {
  '1BHK': '1 BHK',
  '2BHK': '2 BHK',
  '3BHK': '3 BHK',
  '4BHK': '4 BHK',
  '5BHK_PLUS': '5 BHK+',
  CUSTOM: 'Custom',
}

export const PRICING_METHOD_LABELS: Record<PricingMethod, string> = {
  FIXED: 'Fixed price',
  PER_SQFT: 'Per sq.ft',
  PER_RFT: 'Per running ft',
  PER_UNIT: 'Per unit',
  CUSTOM_QUOTE: 'Custom quotation',
}

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  SITE_VISIT_SCHEDULED: 'Site Visit Scheduled',
  QUOTED: 'Quoted',
  WON: 'Won',
  LOST: 'Lost',
}

export function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}
