import { redirect } from 'next/navigation'

/** Retired route: product configuration now opens as a drawer inside the Design Workspace. */
export default async function LegacyProductConfiguratorRedirect({
  params,
}: {
  params: Promise<{ productId: string }>
}) {
  const { productId } = await params
  redirect(`/interior-studio/design?product=${encodeURIComponent(productId)}`)
}
