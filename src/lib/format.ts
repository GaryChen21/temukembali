import type {
  PostCategory,
  PostStatus,
  PostType,
  ReportReason,
  ResponseStatus,
  ResponseType,
} from '@/lib/types'

export const postTypeLabel: Record<PostType, string> = {
  LOST: 'Hilang',
  FOUND: 'Ditemukan',
}

export const postStatusLabel: Record<PostStatus, string> = {
  OPEN: 'Terbuka',
  RESERVED: 'Direservasi',
  RESOLVED: 'Selesai',
  CLOSED: 'Ditutup',
  REMOVED: 'Dihapus',
}

export const categoryLabel: Record<PostCategory, string> = {
  ELECTRONICS: 'Elektronik',
  DOCUMENT: 'Dokumen',
  ACCESSORY: 'Aksesori',
  CLOTHING: 'Pakaian',
  BAG: 'Tas',
  KEY: 'Kunci',
  WALLET: 'Dompet',
  BOOK: 'Buku',
  OTHER: 'Lainnya',
}

export const responseTypeLabel: Record<ResponseType, string> = {
  OWNERSHIP_CLAIM: 'Klaim kepemilikan',
  POSSIBLE_MATCH: 'Kemungkinan cocok',
}

export const responseStatusLabel: Record<ResponseStatus, string> = {
  PENDING: 'Menunggu',
  ACCEPTED: 'Diterima',
  REJECTED: 'Ditolak',
  WITHDRAWN: 'Dibatalkan',
  COMPLETED: 'Selesai',
}

export const reportReasonLabel: Record<ReportReason, string> = {
  SPAM: 'Spam / promosi',
  FRAUD: 'Penipuan',
  PERSONAL_DATA: 'Data pribadi',
  INAPPROPRIATE: 'Konten tidak pantas',
  OTHER: 'Lainnya',
}

export const categoryOptions = Object.entries(categoryLabel).map(([value, label]) => ({
  value: value as PostCategory,
  label,
}))

export const reportReasonOptions = Object.entries(reportReasonLabel).map(([value, label]) => ({
  value: value as ReportReason,
  label,
}))

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function errorMessage(error: unknown, fallback = 'Terjadi kesalahan. Coba lagi.'): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message
    if (typeof message === 'string' && message.trim()) return message
  }
  return fallback
}