import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = [
  '/',
  '/proyectos',
  '/proyectos/lockin',
  '/proyectos/secondthought',
  '/proyectos/costriver',
  '/sobre-mi',
  '/contacto',
  '/no-existe',
];

for (const route of routes) {
  test(`${route} sin violaciones WCAG 2.x A/AA`, async ({ page }) => {
    await page.goto(route);
    if (route === '/') {
      await expect(page.locator('.spiral canvas')).toBeHidden();
      await expect(page.locator('.covers article').first()).toBeVisible();
    }
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const summary = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target.join(' ')),
    }));
    expect(summary).toEqual([]);
  });
}
