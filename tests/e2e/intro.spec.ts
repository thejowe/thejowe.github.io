import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectList(page: Page) {
  await expect(page.locator('.spiral canvas')).toBeHidden();
  await expect(page.locator('.project-index')).toBeHidden();
  const articles = page.locator('.covers article');
  await expect(articles.first().getByRole('link')).toBeVisible();
  await expect(page.locator('.covers article:visible')).toHaveCount(await articles.count());
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
}

test.describe('lista sin JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  test('todos los proyectos tienen enlaces HTML', async ({ page }) => {
    await page.goto('/');
    await expectList(page);
  });
});

test.use({
  reducedMotion: 'no-preference',
  launchOptions: {
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  },
});

test.describe('espiral', () => {
  test('sin WebGL conserva la lista y no descarga la escena', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
    });
    await page.goto('/');
    await expect(page.locator('.utilities time')).toHaveText(/\(Lleida\) \d\d:\d\d/);
    await page.evaluate(() => new Promise<void>((resolve) => requestIdleCallback(() => resolve())));
    await expectList(page);
    expect(
      await page.evaluate(() =>
        performance.getEntriesByType('resource').some(({ name }) => name.includes('spiral-scene')),
      ),
    ).toBe(false);
  });

  test('teclado e índice alcanzan las portadas; reducir movimiento recupera la lista', async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.goto('/');
    await expect(page.locator('.interactive canvas')).toBeVisible({ timeout: 30000 });
    const advance = page.locator('.advance');
    const rows = page.locator('.project-index button');
    const articles = page.locator('.covers article');
    await expect(advance).toBeVisible();
    await expect(page.locator('.covers article:visible')).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await expect(articles.first()).toBeVisible({ timeout: 15000 });
    await expect(articles.first().getByRole('link')).toHaveAttribute(
      'href',
      'https://getcofounder.app/',
    );
    await expect(rows.first()).toHaveAttribute('aria-current', 'true');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map(({ id }) => id)).toEqual([]);
    await expect(rows).toHaveCount(3);
    await page.keyboard.press('PageDown');
    await expect(articles.nth(1)).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('PageUp');
    await expect(articles.first()).toBeVisible({ timeout: 15000 });
    await rows.last().click();
    await expect(articles.last()).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('ArrowLeft');
    await expect(articles.nth(1)).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('ArrowLeft');
    await expect(articles.first()).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('ArrowUp');
    await expect(advance).toBeVisible({ timeout: 15000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expectList(page);
  });
});
