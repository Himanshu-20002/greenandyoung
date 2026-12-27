const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dnmebxa5g'

/**
 * Builds a deterministic Cloudinary CDN image URL with automatic format (AVIF/WebP)
 * and automatic perceptual quality optimization.
 */
export function cloudinaryImageUrl(publicId: string, transforms = 'f_auto,q_auto'): string {
  const cleanId = publicId.replace(/^\/+/, '')
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transforms}/${cleanId}`
}

/**
 * Builds a deterministic Cloudinary CDN video URL with automatic codec/quality optimization.
 */
export function cloudinaryVideoUrl(publicId: string, transforms = 'f_auto,q_auto'): string {
  const cleanId = publicId.replace(/^\/+/, '')
  return `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/${transforms}/${cleanId}`
}

export const CLOUDINARY_CLOUD = CLOUD_NAME
