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
      name: 'Encontre o espaço certo para seu próximo evento.',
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
