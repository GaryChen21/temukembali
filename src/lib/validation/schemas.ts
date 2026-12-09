import { z } from 'zod'

const today = () => new Date().toISOString().slice(0, 10)

const isoDate = z
  .string()
  .min(1, 'Tanggal wajib diisi')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Format tanggal tidak valid')
  .refine((value) => value <= today(), 'Tanggal tidak boleh di masa depan')
  .refine((value) => value >= '2000-01-01', 'Tanggal terlalu lama')

export const loginSchema = z.object({
  email: z.email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Nama minimal 2 karakter')
      .max(60, 'Nama maksimal 60 karakter'),
    email: z.email('Format email tidak valid'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    confirmPassword: z.string().min(8, 'Konfirmasi password wajib diisi'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'Konfirmasi password tidak sama',
    path: ['confirmPassword'],
  })

export const resetRequestSchema = z.object({
  email: z.email('Format email tidak valid'),
})

export const passwordUpdateSchema = z
  .object({
    password: z.string().min(8, 'Password minimal 8 karakter'),
    confirmPassword: z.string().min(8, 'Konfirmasi password wajib diisi'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'Konfirmasi password tidak sama',
    path: ['confirmPassword'],
  })

export const postSchema = z
  .object({
    postType: z.enum(['LOST', 'FOUND']),
    title: z
      .string()
      .trim()
      .min(4, 'Judul minimal 4 karakter')
      .max(120, 'Judul maksimal 120 karakter'),
    category: z.enum([
      'ELECTRONICS',
      'DOCUMENT',
      'ACCESSORY',
      'CLOTHING',
      'BAG',
      'KEY',
      'WALLET',
      'BOOK',
      'OTHER',
    ]),
    publicDescription: z
      .string()
      .trim()
      .min(10, 'Deskripsi minimal 10 karakter')
      .max(2000, 'Deskripsi maksimal 2000 karakter'),
    verificationQuestion: z.string().trim().max(300, 'Maksimal 300 karakter').optional(),
    eventDate: isoDate,
    generalArea: z
      .string()
      .trim()
      .min(2, 'Area minimal 2 karakter')
      .max(100, 'Area maksimal 100 karakter'),
  })
  .superRefine((value, ctx) => {
    if (value.postType === 'FOUND' && (value.verificationQuestion ?? '').trim().length < 5) {
      ctx.addIssue({
        code: 'custom',
        path: ['verificationQuestion'],
        message: 'Post FOUND wajib punya pertanyaan verifikasi (minimal 5 karakter)',
      })
    }
  })

export const claimSchema = z.object({
  evidence: z
    .string()
    .trim()
    .min(10, 'Bukti minimal 10 karakter')
    .max(2000, 'Bukti maksimal 2000 karakter'),
})

export const reportSchema = z.object({
  reason: z.enum(['SPAM', 'FRAUD', 'PERSONAL_DATA', 'INAPPROPRIATE', 'OTHER']),
  note: z.string().trim().max(500, 'Catatan maksimal 500 karakter').optional(),
})

export const handoverSchema = z.object({
  handoverNote: z
    .string()
    .trim()
    .min(3, 'Handover note minimal 3 karakter')
    .max(1000, 'Handover note maksimal 1000 karakter'),
})

export const moderationSchema = z.object({
  action: z.enum(['DISMISS_REPORTS', 'REMOVE_POST']),
  reason: z.string().trim().min(3, 'Reason wajib diisi, minimal 3 karakter'),
})

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type ResetRequestValues = z.infer<typeof resetRequestSchema>
export type PasswordUpdateValues = z.infer<typeof passwordUpdateSchema>
export type PostValues = z.infer<typeof postSchema>
export type ClaimValues = z.infer<typeof claimSchema>
export type ReportValues = z.infer<typeof reportSchema>
export type HandoverValues = z.infer<typeof handoverSchema>
export type ModerationValues = z.infer<typeof moderationSchema>