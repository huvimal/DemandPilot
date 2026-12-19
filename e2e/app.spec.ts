import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test.beforeEach(({ page }) => { page.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) throw new Error(`Unexpected request to ${r.url()}`) }) })
test('reads the sample, changes product, stock and horizon', async ({ page }) => {
  await page.goto('/?lang=vi')
  await page.getByRole('button', { name: 'Chăn bông' }).click(); await expect(page.locator('h1')).toContainText('chăn bông')
  await expect(page.getByText('Có mùa rõ rệt.')).toBeVisible()
  const buy = page.locator('.buy'); await expect(buy).toContainText('Nhập thêm'); await page.getByLabel('Đang có').fill('99999'); await expect(buy).toContainText('Đủ hàng')
  await page.getByText('Xem dạng bảng').click(); await expect(page.locator('tbody tr')).toHaveCount(6); await page.getByLabel('Nhìn trước').selectOption('12'); await expect(page.locator('tbody tr')).toHaveCount(12)
})
test('a file of daily sales, and the saved forecast', async ({ page }) => {
  await page.goto('/?lang=en')
  const rows = Array.from({ length: 120 }, (_, i) => `${new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)},<b>SKU1</b>,${20 + (i % 7) * 3}`)
  await page.getByTestId('file').setInputFiles({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('date,sku,units\n' + rows.join('\n')) })
  await expect(page.locator('h1')).toContainText('<b>SKU1</b>'); await page.getByLabel('Count by').selectOption('day'); await expect(page.getByText('Clear seasons.')).toBeVisible()
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download forecast' }).click(); expect(readFileSync(await (await wait).path(), 'utf8').trim().split('\r\n')).toHaveLength(15)
})
test('explains a file without dates', async ({ page }) => { await page.goto('/?lang=en'); await page.getByTestId('file').setInputFiles({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\nx,y') }); await expect(page.getByRole('alert')).toBeVisible(); await expect(page.locator('h1')).toContainText('Expect') })
test('fits a phone and shows values under the pointer', async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/?lang=vi'); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390); await page.locator('.chart svg').hover(); await expect(page.locator('.tip')).toBeVisible() })
