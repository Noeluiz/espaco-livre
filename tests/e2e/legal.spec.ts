import { expect, test } from '@playwright/test';

test('abre as três minutas pelo rodapé e mantém a navegação e a marca em diferentes telas', async ({
  page,
}) => {
  // Em desenvolvimento, as três rotas podem compilar a frio nesta jornada.
  test.setTimeout(90_000);
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'EspaçoLivre, início' }).locator('img'),
  ).toBeVisible();
  for (const [title, path] of [
    ['Política de Privacidade', '/privacidade'],
    ['Termos de Uso', '/termos-de-uso'],
    ['Política de Cookies', '/politica-de-cookies'],
  ]) {
    await page
      .getByRole('navigation', { name: 'Privacidade e termos' })
      .getByRole('link', { name: title })
      .click();
    await expect(page).toHaveURL(new RegExp(path + '$'), { timeout: 25_000 });
    await expect(page).toHaveTitle(title + ' · EspaçoLivre');
    await expect(
      page.getByRole('heading', { level: 1, name: title }),
    ).toBeVisible();
    await expect(
      page.getByText('Minuta sujeita à revisão antes da operação comercial.'),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
    await expect(page.locator('meta[name=robots]')).toHaveAttribute(
      'content',
      /noindex/,
    );
  }
  expect(await page.context().cookies()).toEqual([]);
});
