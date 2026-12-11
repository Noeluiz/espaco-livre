import { expect, test } from '@playwright/test';

test('abre a página inicial e adapta o conteúdo à tela', async ({
  page,
}, info) => {
  const mobile = info.project.name.includes('mobile');
  if (mobile) await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('EspaçoLivre');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', {
      level: 1,
      name: 'Grandes momentos começam no lugar certo.',
    }),
  ).toBeVisible();
  await expect(
    main.getByRole('button', { name: 'Buscar espaços' }),
  ).toBeVisible();

  const hasHorizontalScroll = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalScroll).toBe(false);
  if (mobile) {
    await page.getByText('Menu', { exact: true }).click();
    await expect(
      page
        .getByRole('navigation', { name: 'Navegação móvel' })
        .getByRole('link', { name: 'Área do proprietário' }),
    ).toBeVisible();
  }
});

test('distingue Home do catálogo e retorna pelo logotipo', async ({ page }) => {
  const home = await page.goto('/');
  expect(home?.request().redirectedFrom()).toBeNull();
  await expect(
    page.getByRole('heading', { name: 'Tem um espaço para eventos?' }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Rodapé' })
    .getByRole('link', { name: 'Explorar espaços' })
    .click();
  // O servidor dev pode compilar o catálogo a frio na primeira navegação.
  await expect(page).toHaveURL(/\/espacos$/, { timeout: 15_000 });
  await expect(
    page.getByRole('heading', { level: 1, name: 'Explore espaços' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'EspaçoLivre, início' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Grandes momentos começam no lugar certo.',
    }),
  ).toBeVisible();
});
