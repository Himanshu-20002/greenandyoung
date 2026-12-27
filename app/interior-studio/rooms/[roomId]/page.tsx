import { redirect } from 'next/navigation'

/** Retired route: room galleries now open inside the Design Workspace. */
export default async function LegacyRoomGalleryRedirect({
  params,
}: {
  params: Promise<{ roomId: string }>
}) {
  const { roomId } = await params
  redirect(`/interior-studio/design?category=${encodeURIComponent(roomId)}`)
}
