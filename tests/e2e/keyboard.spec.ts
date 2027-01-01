import { expect, test } from '@playwright/test';

test.describe('teclado', () => {
  test.use({ reducedMotion: 'reduce' });

  test('todos los enlaces y controles son alcanzables con Tab y muestran foco visible', async ({
    page,
  }) => {
    await page.goto('/');
    const total = await page
      .locator('a[href], button, input, select, textarea, [tabindex="0"]')
      .evaluateAll(
        (els) =>
          els.filter((el) => {
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            return (
              (r.width > 0 && r.height > 0 && s.visibility !== 'hidden') || el.matches('.skip-link')
            );
          }).length,
      );
    expect(total).toBeGreaterThan(3);

    for (let i = 0; i < total + 2; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        el.setAttribute('data-seen', '');
        const s = getComputedStyle(el);
        const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
        const shadow = s.boxShadow !== 'none';
        return {
          key: `${el.tagName}|${el.getAttribute('href') ?? el.getAttribute('aria-label') ?? el.textContent?.trim()}`,
          visible: outline || shadow,
        };
      });
      if (!info) continue;
      expect(info.visible, `sin indicador de foco en ${info.key}`).toBe(true);
    }
    expect(await page.locator('[data-seen]').count()).toBe(total);
  });

  test('el skip-link lleva el foco al contenido principal', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('main#contenido')).toBeFocused();
  });

  test('la navegación principal funciona solo con teclado', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Sobre mí' }).first().focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/sobre-mi/);
    await expect(page.getByRole('link', { name: 'Sobre mí' }).first()).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
