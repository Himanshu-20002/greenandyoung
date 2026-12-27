import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
  secure: true,
})

export interface UploadedCloudinaryAsset {
  secureUrl: string
  publicId: string
  width: number
  height: number
  format: string
  bytes: number
}

export async function uploadImageAsset(
  fileStr: string,
  folder: string = 'green-and-young/general',
  options: { publicId?: string; overwrite?: boolean } = {}
): Promise<UploadedCloudinaryAsset> {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new Error('Cloudinary environment variables are not configured.')
  }

  const uploadResponse = await cloudinary.uploader.upload(fileStr, {
    folder,
    ...(options.publicId ? { public_id: options.publicId, unique_filename: false } : {}),
    overwrite: options.overwrite ?? false,
    resource_type: 'image',
    transformation: [{ width: 1920, height: 1920, crop: 'limit' }],
  })

  return {
    secureUrl: uploadResponse.secure_url,
    publicId: uploadResponse.public_id,
    width: uploadResponse.width,
    height: uploadResponse.height,
    format: uploadResponse.format,
    bytes: uploadResponse.bytes,
  }
}

export async function uploadImage(
  fileStr: string,
  folder: string = 'green-and-young/general'
): Promise<string> {
  const asset = await uploadImageAsset(fileStr, folder)
  return asset.secureUrl
}

export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!publicId) return
  await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
}

export default cloudinary
