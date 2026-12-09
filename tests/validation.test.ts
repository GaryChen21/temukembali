import { describe, expect, it } from 'vitest'
import {
  claimSchema,
  handoverSchema,
  postSchema,
  registerSchema,
  reportSchema,
} from '@/lib/validation/schemas'

const today = new Date().toISOString().slice(0, 10)
const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)

const foundPost = {
  postType: 'FOUND' as const,
  title: 'Tumbler hitam ditemukan',
  category: 'ACCESSORY' as const,
  publicDescription: 'Tumbler stainless hitam tanpa tutup di meja lantai 2.',
  eventDate: today,
  generalArea: 'Gedung A - Lantai 2',
}

describe('postSchema', () => {
  it('menolak FOUND tanpa pertanyaan verifikasi', () => {
    const result = postSchema.safeParse({ ...foundPost, verificationQuestion: '' })
    expect(result.success).toBe(false)
  })

  it('menerima FOUND dengan pertanyaan verifikasi', () => {
    const result = postSchema.safeParse({
      ...foundPost,
      verificationQuestion: 'Sebutkan stiker di bagian bawah',
    })
    expect(result.success).toBe(true)
  })

  it('menerima LOST tanpa pertanyaan verifikasi', () => {
    const result = postSchema.safeParse({
      ...foundPost,
      postType: 'LOST',
      verificationQuestion: '',
    })
    expect(result.success).toBe(true)
  })

  it('menolak tanggal di masa depan', () => {
    const result = postSchema.safeParse({
      ...foundPost,
      verificationQuestion: 'Sebutkan stiker di bagian bawah',
      eventDate: tomorrow,
    })
    expect(result.success).toBe(false)
  })

  it('menolak deskripsi terlalu pendek', () => {
    const result = postSchema.safeParse({
      ...foundPost,
      verificationQuestion: 'Stiker',
      publicDescription: 'pendek',
    })
    expect(result.success).toBe(false)
  })
})

describe('claimSchema', () => {
  it('menolak bukti kurang dari 10 karakter', () => {
    expect(claimSchema.safeParse({ evidence: 'pendek' }).success).toBe(false)
  })

  it('menerima bukti yang memadai', () => {
    expect(claimSchema.safeParse({ evidence: 'Ada stiker kucing oranye di bawah' }).success).toBe(true)
  })
})

describe('reportSchema', () => {
  it('menolak alasan di luar enum', () => {
    expect(reportSchema.safeParse({ reason: 'LAINNYA' }).success).toBe(false)
  })

  it('menerima alasan valid tanpa catatan', () => {
    expect(reportSchema.safeParse({ reason: 'SPAM' }).success).toBe(true)
  })
})

describe('handoverSchema', () => {
  it('menolak note kosong', () => {
    expect(handoverSchema.safeParse({ handoverNote: ' ' }).success).toBe(false)
  })
})

describe('registerSchema', () => {
  it('menolak konfirmasi password berbeda', () => {
    const result = registerSchema.safeParse({
      displayName: 'Ayu',
      email: 'ayu@example.test',
      password: 'Password123!',
      confirmPassword: 'Password124!',
    })
    expect(result.success).toBe(false)
  })
})