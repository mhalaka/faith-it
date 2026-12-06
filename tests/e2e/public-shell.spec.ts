import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the built public shell is localized, responsive and accessible by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Rooted in Orthodoxy. Growing in faith.' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Faith It' })).toBeFocused();
  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { name: /Ancrés/ })).toBeVisible();
  await page.getByRole('link', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: /الأرثوذكسية/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('navigation', { name: 'اللغة' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('the installed worker serves only approved shell files offline', async ({ page, context, request }) => {
  const readiness = await request.get('/api/v1/ready');
  expect(readiness.status()).toBe(200);
  expect(readiness.headers()['cache-control']).toBe('no-store');
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.map(({ sizes }: { sizes: string }) => sizes)).toEqual(['192x192', '512x512']);
  await page.goto('/?lang=ar');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: /الأرثوذكسية/ })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('أنت غير متصل بالإنترنت.');
  expect(await page.evaluate(async () => {
    try { await fetch('/api/v1/health'); return 'unexpected response'; } catch { return 'network required'; }
  })).toBe('network required');
  await context.setOffline(false);
  await expect(page.getByRole('status')).toBeHidden();
});
