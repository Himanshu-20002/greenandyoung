import { redirect } from 'next/navigation'

/** Retired route: merged into the Review & Request step. */
export default function LegacyMyProjectRedirect() {
  redirect('/interior-studio/review')
}
