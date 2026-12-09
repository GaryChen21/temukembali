import { test, expect } from '@playwright/test'

test('guest dapat browse dan membuka detail post', async ({ page }) => {
  await page.goto('/browse')
  await expect(page.getByRole('heading', { name: /Jelajahi barang hilang/i })).toBeVisible()

  const card = page.getByRole('link', { name: /Tumbler stainless hitam/i }).first()
  await expect(card).toBeVisible()
  await card.click()

  await expect(page.getByRole('heading', { name: /Tumbler stainless hitam/i })).toBeVisible()
  await expect(page.getByText('Pertanyaan verifikasi').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Masuk untuk merespons' })).toBeVisible()
  await expect(page.getByText(/stiker kucing oranye dan nama/)).toHaveCount(0)
})

test('member dapat login dan melihat dashboard miliknya', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('ayu@temukembali.test')
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Masuk' }).click()

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Post saya' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Dompet kulit cokelat/i })).toBeVisible()
})

test('moderator melihat antrean report', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('citra@temukembali.test')
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page).toHaveURL(/\/moderation$/)

  await expect(page.getByRole('heading', { name: 'Moderasi' })).toBeVisible()
  await expect(page.getByText(/Kunci motor dengan gantungan kain/).first()).toBeVisible()
  await expect(page.getByText(/Spam/).first()).toBeVisible()
})

test('halaman publik menolak deep link dashboard tanpa login', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Masuk', level: 2 })).toBeVisible()
})