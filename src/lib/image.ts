import imageCompression from 'browser-image-compression'
import { itemImagesBucket, supabase } from '@/lib/supabase/client'

export const MAX_IMAGE_MB = Number(import.meta.env.VITE_MAX_IMAGE_MB || '1')
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const RAW_LIMIT_MB = 10

export function validateImage(file: File): void {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Format gambar harus JPEG, PNG, atau WebP.')
  }
  if (file.size > RAW_LIMIT_MB * 1024 * 1024) {
    throw new Error(`Ukuran gambar awal maksimal ${RAW_LIMIT_MB} MB.`)
  }
}

/**
 * Re-encode lewat canvas: menghapus EXIF/GPS dan menurunkan ukuran.
 */
export async function compressItemImage(file: File): Promise<File> {
  validateImage(file)
  const compressed = await imageCompression(file, {
    maxSizeMB: MAX_IMAGE_MB,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    initialQuality: 0.8,
    fileType: 'image/jpeg',
  })
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
  return new File([compressed], `${baseName}.jpg`, { type: 'image/jpeg' })
}

export async function uploadItemImage(
  userId: string,
  postId: string,
  file: File,
): Promise<string> {
  const path = `${userId}/${postId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(itemImagesBucket).upload(path, file, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (error) throw new Error(error.message)
  return path
}

export async function removeItemImage(path: string | null): Promise<void> {
  if (!path) return
  if (path.startsWith('/') || /^https?:\/\//.test(path)) return
  const { error } = await supabase.storage.from(itemImagesBucket).remove([path])
  if (error) throw new Error(error.message)
}