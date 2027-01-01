import { expect, test } from '@playwright/test';

const routes = ['/', '/proyectos', '/proyectos/lockin', '/sobre-mi', '/contacto'];

test('portada con índice de proyectos reales y navegación', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('thejowe');
  await expect(page.locator('.masthead nav a')).toHaveText(['[Proyectos]', 'Sobre mí', 'Contacto']);
  const links = page.locator('#contenido article a');
  await expect(links).toHaveCount(3);
  await expect(links.first()).toHaveAttribute('href', 'https://getcofounder.app/');
  await expect(links.last()).toHaveAttribute('href', 'https://costriver.com/');
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
  }
});

for (const route of routes) {
  test(`${route} responde 200 y tiene title y description`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(/.+/);
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect((desc ?? '').length).toBeGreaterThan(20);
    await expect(page.locator('main#contenido')).toBeVisible();
    // Todas las páginas comparten cabecera, papel y reloj con la portada
    await expect(page.locator('.masthead .talk')).toBeVisible();
    await expect(page.locator('.utilities time')).toHaveText(/\(Lleida\)/);
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(227, 230, 233)');
  });
}

test('el rótulo de cristal lleva a la portada y solo sale en las páginas interiores', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.mark')).toHaveCount(0);
  for (const route of ['/proyectos', '/sobre-mi', '/contacto']) {
    await page.goto(route);
    await page.getByRole('link', { name: 'thejowe, inicio', exact: true }).click();
    await expect(page).toHaveURL('/');
  }
});

test('la ruta inexistente sirve la 404', async ({ page }) => {
  const res = await page.goto('/no-existe');
  expect(res?.status()).toBe(404);
});

test('robots.txt apunta al sitemap y el sitemap existe', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain('Sitemap: https://thejowe.github.io/sitemap-index.xml');
  expect((await request.get('/sitemap-index.xml')).status()).toBe(200);
});

test('el skip-link es el primer elemento enfocable', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
});
