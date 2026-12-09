import { describe, expect, it } from 'vitest'
import { cn, errorMessage, formatDate, formatDateTime } from '@/lib/format'

describe('formatDate', () => {
  it('memformat tanggal ISO pendek', () => {
    expect(formatDate('2026-11-30')).toContain('2026')
  })

  it('mengembalikan tanda hubung untuk nilai kosong', () => {
    expect(formatDate(null)).toBe('-')
  })
})

describe('formatDateTime', () => {
  it('memuat jam dan menit', () => {
    const formatted = formatDateTime('2026-11-30T07:58:34Z')
    expect(formatted).toMatch(/\d{2}[.:]\d{2}/)
  })
})

describe('errorMessage', () => {
  it('memakai message dari Error', () => {
    expect(errorMessage(new Error('Gagal total'))).toBe('Gagal total')
  })

  it('memakai fallback untuk nilai aneh', () => {
    expect(errorMessage(null, 'Fallback')).toBe('Fallback')
  })
})

describe('cn', () => {
  it('menggabungkan kelas truthy', () => {
    expect(cn('a', false, null, 'b')).toBe('a b')
  })
})