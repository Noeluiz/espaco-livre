import { expect, test } from '../support/portal-browser';

const password = process.env.TEST_OWNER_PASSWORD;
if (!password)
  throw new Error('Use npm run test:e2e:auth para preparar o banco de testes.');

const serraSpace = '20000000-0000-4000-8000-000000000001';
const valeSpace = '20000000-0000-4000-8000-000000000002';
const serraReservation = '40000000-0000-4000-8000-000000000002';
const valeReservation = '40000000-0000-4000-8000-000000000005';

test.describe('login antes da hidratação', () => {
  test.use({ javaScriptEnabled: false });

  test('mantém o formulário desabilitado sem JavaScript', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('E-mail', { exact: true })).toBeDisabled();
    await expect(page.getByLabel('Senha', { exact: true })).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Entrar', exact: true }),
    ).toBeDisabled();
    const notice = page.locator('form noscript p');
    await expect(notice).toBeVisible();
    await expect(notice).toHaveText(
      'Ative o JavaScript para entrar na área do proprietário.',
    );
  });
});

test('redireciona o acesso direto, mostra erro acessível, autentica e encerra a sessão', async ({
  page,
}, testInfo) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/u);
  await expect(
    page.getByRole('heading', { name: 'Bem-vindo de volta' }),
  ).toBeVisible();
  expect(
    (await page.request.get('/api/owner/spaces/' + serraSpace)).status(),
  ).toBe(401);

  await page.getByLabel('E-mail', { exact: true }).fill('serra@example.test');
  await page
    .getByLabel('Senha', { exact: true })
    .fill('senha-incorreta-de-teste');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'E-mail ou senha inválidos.',
  );

  await page.getByLabel('Senha', { exact: true }).clear();
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute(
    'type',
    'text',
  );
  await page.getByRole('button', { name: 'Ocultar senha' }).click();
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/u);
  await expect(
    page.getByRole('heading', { name: 'Painel do proprietário' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Seus espaços' })
      .getByText('Chácara Exemplo Serra'),
  ).toBeVisible();
  await expect(page.getByText('Salão Exemplo Vale')).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
  if (testInfo.project.name.includes('mobile')) {
    const sidebar = await page.getByRole('complementary').boundingBox();
    expect(sidebar?.height ?? Infinity).toBeLessThanOrEqual(92);
  }

  expect(
    (await page.request.get('/api/owner/spaces/' + serraSpace)).status(),
  ).toBe(200);
  expect(
    (
      await page.request.get('/api/owner/reservations/' + serraReservation)
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.get(
        '/api/owner/spaces/' +
          valeSpace +
          '?ownerId=10000000-0000-4000-8000-000000000002',
      )
    ).status(),
  ).toBe(404);
  expect(
    (
      await page.request.get('/api/owner/reservations/' + valeReservation)
    ).status(),
  ).toBe(404);
  expect(
    (await page.request.get('/api/owner/spaces/id-invalido')).status(),
  ).toBe(404);

  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/u);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/u);
  expect(
    (
      await page.request.get('/api/owner/reservations/' + serraReservation)
    ).status(),
  ).toBe(401);
});

test('aplica o mesmo isolamento ao segundo proprietário', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill('vale@example.test');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/u);
  await expect(
    page
      .getByRole('region', { name: 'Seus espaços' })
      .getByText('Salão Exemplo Vale'),
  ).toBeVisible();
  await expect(page.getByText('Chácara Exemplo Serra')).toHaveCount(0);
  expect(
    (await page.request.get('/api/owner/spaces/' + valeSpace)).status(),
  ).toBe(200);
  expect(
    (
      await page.request.get('/api/owner/reservations/' + valeReservation)
    ).status(),
  ).toBe(200);
  expect(
    (await page.request.get('/api/owner/spaces/' + serraSpace)).status(),
  ).toBe(404);
  expect(
    (
      await page.request.get('/api/owner/reservations/' + serraReservation)
    ).status(),
  ).toBe(404);
});
