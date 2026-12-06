import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ baseURL: 'http://127.0.0.1:3100' });

function contrastRatio(a: number[], b: number[]) {
  function luminance(rgb: number[]) {
    const weights = [0.2126, 0.7152, 0.0722];
    return rgb.reduce((sum, value, index) => {
      const channel = value / 255;
      const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      return sum + linear * (weights[index] ?? 0);
    }, 0);
  }
  const values = [luminance(a), luminance(b)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

const pairs = [
  ['text', 'canvas', 4.5], ['text', 'surface', 4.5], ['text', 'surface-muted', 4.5],
  ['text-muted', 'canvas', 4.5], ['text-muted', 'surface', 4.5], ['text-muted', 'surface-muted', 4.5],
  ['accent-text', 'canvas', 4.5], ['accent-text', 'accent-surface', 4.5],
  ['on-primary', 'primary', 4.5], ['on-primary', 'primary-hover', 4.5],
  ['success-text', 'success-bg', 4.5], ['warning-text', 'warning-bg', 4.5],
  ['error-text', 'error-bg', 4.5], ['info-text', 'info-bg', 4.5],
  ['control-border', 'surface', 3], ['control-border', 'surface-muted', 3], ['primary-edge', 'surface', 3],
  ['focus', 'canvas', 3], ['focus', 'surface', 3], ['focus', 'surface-muted', 3],
] as const;

test('light, dark and both high-contrast palettes pass semantic contrast pairs and axe', async ({ page }) => {
  await page.goto('/design-system?lang=en');
  await expect(page.getByRole('heading', { name: 'Midnight & Gold' })).toBeVisible();
  const appearance = page.getByRole('button', { name: 'Appearance', exact: true });
  const settings = page.getByRole('dialog', { name: 'Appearance' });
  for (const theme of ['light', 'dark']) {
    for (const high of [false, true]) {
      await appearance.click();
      await settings.getByLabel('Color theme').selectOption(theme);
      await settings.getByLabel('High contrast').setChecked(high);
      await settings.getByLabel('Reduce motion').check();
      await settings.getByRole('button', { name: 'Close' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator('html')).toHaveAttribute('data-contrast', high ? 'high' : 'standard');
      await expect(page.locator('.fi-skeleton-shape')).toHaveCSS('animation-name', 'none');

      const colors = await page.evaluate((tokens) => {
        const probe = document.createElement('span');
        document.body.append(probe);
        const resolved = tokens.map((token) => {
          probe.style.color = `var(--${token})`;
          return (getComputedStyle(probe).color.match(/\d+/g) ?? []).map(Number);
        });
        probe.remove();
        return resolved;
      }, pairs.flatMap(([foreground, background]) => [foreground, background]));
      for (const [index, [foreground, background, minimum]] of pairs.entries()) {
        const ratio = contrastRatio(colors[index * 2]!, colors[index * 2 + 1]!);
        expect(ratio, `${theme} ${high ? 'high' : 'standard'}: ${foreground} on ${background}`).toBeGreaterThanOrEqual(minimum);
      }
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
    }
  }
});

test('gallery validation, menus, tooltips, dialogs and feedback support keyboard and focus', async ({ page }) => {
  await page.goto('/design-system?lang=en');
  await expect(page.getByRole('heading', { name: 'Midnight & Gold' })).toBeVisible();
  const email = page.getByRole('textbox', { name: 'Email address' });
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(/Enter a valid email address/);
  await email.fill('reader@example.test');
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(page.getByText('The example form is valid.')).toBeVisible();
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');

  const help = page.getByRole('button', { name: 'Help' });
  await help.focus();
  await expect(page.getByRole('tooltip')).toBeVisible();
  await expect(help).toHaveAccessibleDescription('Reading controls are in the Reading section.');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toBeHidden();
  await expect(help).toBeFocused();

  const options = page.getByRole('button', { name: 'Options' });
  await options.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Show notification' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Go to reading' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(options).toBeFocused();
  await expect(page.getByRole('menu')).toBeHidden();
  await options.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Reading', exact: true })).toBeFocused();

  const opener = page.getByRole('button', { name: 'Open dialog' });
  await opener.click();
  await expect(page.getByRole('dialog', { name: 'Reading preferences' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();

  const notify = page.getByRole('button', { name: 'Show notification', exact: true });
  await notify.click();
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(notify).toBeFocused();
  await page.getByRole('button', { name: 'Add a sample item' }).click();
  await expect(page.getByText('An example list item')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('The preview loaded.')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Reading progress' })).toBeVisible();
});

test('Arabic layout mirrors controls, supports RTL tab keys and renders the reading scripts', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/design-system?lang=ar');
  await expect(page.getByRole('heading', { name: 'Midnight & Gold' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const wordmark = await page.getByRole('link', { name: 'Faith It', exact: true }).boundingBox();
  const appearance = await page.getByRole('button', { name: 'المظهر', exact: true }).boundingBox();
  expect(wordmark!.x).toBeGreaterThan(appearance!.x);
  await expect(page.locator('button .fi-icon[data-directional]')).toHaveCSS('transform', 'matrix(-1, 0, 0, 1, 0, 0)');

  const latin = page.getByRole('tab', { name: 'اللاتينية' });
  await expect(latin).toHaveAttribute('aria-selected', 'true');
  await latin.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'العربية' })).toBeFocused();
  await expect(page.locator('article.fi-reading:visible')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('article.fi-reading:visible')).toHaveCSS('font-family', /Noto Naskh Arabic/);
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'القبطية' })).toBeFocused();
  const reader = page.locator('article.fi-reading:visible');
  await expect(reader).toHaveAttribute('lang', 'cop');
  await expect(reader).toHaveAttribute('dir', 'ltr');
  await expect(reader).toHaveCSS('font-family', /Noto Sans Coptic/);
  expect(await page.evaluate(async () => (await document.fonts.load('1rem "Noto Sans Coptic"', 'Ⲁ')).length)).toBe(1);
  await page.getByLabel('حجم النص').selectOption('large');
  await page.getByLabel('تباعد الأسطر').selectOption('relaxed');
  await expect(reader).toHaveCSS('font-size', '22px');
  await expect(reader).toHaveCSS('line-height', '44px');

  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.reload();
  await expect(page.getByLabel('حجم النص')).toHaveValue('large');
  await expect(page.getByLabel('تباعد الأسطر')).toHaveValue('relaxed');
});
