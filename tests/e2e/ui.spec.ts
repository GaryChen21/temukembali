import { test, expect } from '@playwright/test'

const AXE_EXCLUDED = ''

async function gotoAndSettle(page: import('@playwright/test').Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

test('guest browse, filter, dan detail tanpa melihat bukti', async ({ page }) => {
  await gotoAndSettle(page, '/browse')
  await expect(page.getByRole('heading', { name: /Jelajahi barang hilang/i })).toBeVisible()

  const row = page.getByRole('link', { name: /Tumbler stainless hitam/i }).first()
  await expect(row).toBeVisible()

  await page.getByLabel('Kata kunci').fill('dompet')
  await expect(page.locator('li').filter({ hasText: /Dompet kulit cokelat/i }).first()).toBeVisible()
  await expect(page.locator('li').filter({ hasText: /Tumbler stainless/i })).toHaveCount(0)

  await page.getByLabel('Tipe').selectOption('FOUND')
  await expect(page.getByText('Tidak ada catatan yang cocok')).toBeVisible()

  await page.getByRole('button', { name: 'Reset filter' }).click()
  await expect(page.locator('li').filter({ hasText: /Tumbler stainless/i }).first()).toBeVisible()

  await page.goto('/posts/aaaaaaaa-0000-4000-8000-000000000001')
  await expect(page.getByRole('heading', { name: /Tumbler stainless hitam/i })).toBeVisible()
  await expect(page.getByRole('img', { name: /Foto Tumbler stainless hitam/i })).toHaveAttribute(
    'src',
    /\/demo\/tumbler\.jpg$/,
  )
  await expect(page.getByText('Pertanyaan verifikasi').first()).toBeVisible()
  await expect(page.getByText(/stiker kucing oranye/)).toHaveCount(0)
})

test('member login, dashboard, dan halaman response saya', async ({ page }) => {
  await gotoAndSettle(page, '/login')
  await page.getByLabel('Email').fill('ayu@temukembali.test')
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 })
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /Dompet kulit cokelat/i })).toBeVisible()
  await expect(page.getByText('Response menunggu', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Buka response saya' }).click()
  await expect(page.getByRole('heading', { name: 'Response saya', level: 1 })).toBeVisible()
  await expect(page.getByText(/Catatan pengambilan/).first()).toBeVisible()
})

test('moderator dapat membuka antrean dan tombol aksi nonaktif tanpa alasan', async ({ page }) => {
  await gotoAndSettle(page, '/login')
  await page.getByLabel('Email').fill('citra@temukembali.test')
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page).toHaveURL(/\/moderation$/, { timeout: 20_000 })

  await page.getByRole('link', { name: 'Moderasi' }).first().click()
  await expect(page.getByRole('heading', { name: 'Moderasi', level: 1 })).toBeVisible()
  await expect(page.getByText(/Kunci motor dengan gantungan kain/).first()).toBeVisible()

  const remove = page.getByRole('button', { name: 'Hapus post' }).first()
  await expect(remove).toBeDisabled()
  await page.getByLabel(/Alasan tindakan/).first().fill('Uji coba alasan')
  await expect(remove).toBeEnabled()
})

test('admin dapat membuka Pos Lost & Found dan mencatat kode simpan', async ({ page }) => {
  await gotoAndSettle(page, '/login')
  await page.getByLabel('Email').fill('poslf@temukembali.test')
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page).toHaveURL(/\/admin$/, { timeout: 20_000 })
  await expect(page.getByRole('heading', { name: 'Pos Lost & Found', level: 1 })).toBeVisible()
  await expect(page.getByText(/Perlu dicatat/).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /Kunci motor dengan gantungan kain/ }).first()).toBeVisible()

  const code = page.getByLabel('Kode simpan').first()
  await code.fill('POS-A / RAK-2')
  await expect(page.getByRole('button', { name: 'Catat penerimaan' }).first()).toBeEnabled()
})

test('guard route dan halaman 404', async ({ page }) => {
  await gotoAndSettle(page, '/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Masuk', level: 2 })).toBeVisible()

  await gotoAndSettle(page, '/halaman-tidak-ada')
  await expect(page.getByRole('heading', { name: /Alamat ini tidak ada/i })).toBeVisible()
})

test('tidak ada overflow horizontal pada viewport mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const path of ['/', '/browse', '/login', '/register', '/privasi', '/aturan']) {
    await gotoAndSettle(page, path)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `overflow di ${path}`).toBeLessThanOrEqual(1)
  }
})

test('keyboard: skip link dan menu mobile dapat dioperasikan', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await gotoAndSettle(page, '/')
  expect(AXE_EXCLUDED).toBe('')

  await page.keyboard.press('Tab')
  const focused = await page.evaluate(() => document.activeElement?.textContent ?? '')
  expect(focused).toContain('Lompat ke konten')

  const menu = page.getByRole('button', { name: 'Buka menu' })
  await menu.click()
  await expect(page.getByRole('navigation', { name: 'Navigasi mobile' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Tutup menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Navigasi mobile' })).toHaveCount(0)
})
