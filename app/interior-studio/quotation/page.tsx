import { redirect } from 'next/navigation'

/** Retired route: merged into the Review & Request step. */
export default function LegacyQuotationRedirect() {
  redirect('/interior-studio/review')
}
