import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectList(page: Page) {
  await expect(page.locator('.spiral-loader')).toBeHidden();
  await expect(page.locator('.masthead')).toBeVisible();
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
  test.describe('pantalla de alta densidad', () => {
    test.use({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 2 });

    test('el zoom mantiene la resolución de la portada', async ({ page }) => {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const zoom = await page.waitForFunction(() => {
        const canvas = document.querySelector<HTMLCanvasElement>(
          '.spiral-loading canvas:not([hidden])',
        );
        return canvas && [canvas.width, canvas.height];
      });
      const portada = page.locator('.interactive canvas');
      await expect(portada).toBeVisible({ timeout: 15000 });
      const size = await portada.evaluate((canvas: HTMLCanvasElement) => [
        canvas.width,
        canvas.height,
      ]);
      expect(size).toEqual([1600, 900]);
      expect(await zoom.jsonValue()).toEqual(size);
    });
  });

  test('el rótulo espera centrado a la escena y un fallo recupera la lista', async ({ page }) => {
    await page.setViewportSize({ width: 1918, height: 959 });
    const scene = page.waitForRequest('**/spiral-scene*.js');
    let release!: () => void;
    const pending = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/spiral-scene*.js', async (route) => {
      await pending;
      await route.abort();
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await scene;
    try {
      const loader = page.locator('.spiral-loader');
      for (const [width, height] of [
        [1918, 959],
        [375, 812],
      ]) {
        await page.setViewportSize({ width, height });
        await expect(loader).toBeVisible();
        await expect(page.locator('.masthead')).toBeHidden();
        await expect(page.locator('.covers')).toBeHidden();
        const box = (await loader.boundingBox())!;
        expect(box.width).toBeLessThan(width * 0.35);
        expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0);
        expect(box.y + box.height / 2).toBeCloseTo(height / 2, 0);
      }
    } finally {
      release();
    }
    await expectList(page);
  });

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
    await expect(page.locator('.spiral-loader')).toBeHidden();
    await expect(page.locator('.intro-caption')).toBeVisible();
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
