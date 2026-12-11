import { expect, test } from '@playwright/test';

test('abre a página inicial e adapta o conteúdo à tela', async ({ page }) => {
  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('EspaçoLivre');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', { level: 1, name: 'EspaçoLivre' }),
  ).toBeVisible();
  await expect(
    main.getByText(/reservas de espaços para eventos/i),
  ).toBeVisible();

  const hasHorizontalScroll = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalScroll).toBe(false);
});
