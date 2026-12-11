import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { expect, test } from '../support/portal-browser';

const password = process.env.TEST_OWNER_PASSWORD;
if (!password)
  throw new Error('Use npm run test:e2e:auth para preparar o banco isolado.');

const listing = '/admin/espacos';
const api = '/api/owner/spaces';
const serraSpace = '20000000-0000-4000-8000-000000000001';
const valeSpace = '20000000-0000-4000-8000-000000000002';
const serraImage = '50000000-0000-4000-8000-000000000001';
const valeImage = '50000000-0000-4000-8000-000000000002';

async function signIn(page: Page, account: 'serra' | 'vale') {
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(account + '@example.test');
  await page.getByLabel('Senha', { exact: true }).fill(password!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole('heading', { name: 'Painel do proprietário' }),
  ).toBeVisible();
}

async function expectResponsive(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
}

test('cadastra, edita, ordena fotos, altera comodidades e confirma visibilidade', async ({
  page,
}, info) => {
  const anonymous = await page.request.get(listing, { maxRedirects: 0 });
  expect(anonymous.status()).toBe(307);
  expect(anonymous.headers().location).toBe('/login');
  await page.goto(listing);
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, 'serra');
  await page.getByRole('link', { name: 'Meus espaços' }).click();
  await expect(
    page.getByRole('heading', { name: 'Meus espaços' }),
  ).toBeVisible();
  await expectResponsive(page);
  await page.getByRole('link', { name: 'Cadastrar espaço' }).click();
  await expect(
    page.getByRole('heading', { name: 'Cadastrar espaço' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cadastrar espaço' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Revise os campos',
  );
  await expect(page.getByLabel('Nome do espaço')).toHaveAttribute(
    'aria-invalid',
    'true',
  );

  const name =
    'Recanto Playwright ' +
    (info.project.name.includes('mobile') ? 'Mobile' : 'Desktop');
  await page.getByLabel('Nome do espaço').fill(name);
  await page
    .getByLabel('Categoria (opcional)', { exact: true })
    .fill('Área de lazer');
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Recanto fictício para eventos de teste.');
  await page.getByLabel('Capacidade máxima').fill('64');
  await page.getByLabel('Preço por diária (R$)').fill('1.230,50');
  await page.getByLabel('Cidade', { exact: true }).fill('Campinas');
  await page.getByLabel('Estado', { exact: true }).selectOption('SP');
  await page.getByRole('checkbox', { name: 'Cozinha', exact: true }).check();
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Adicionar imagens' }).click();
  await (
    await picker
  ).setFiles([
    'src/features/spaces/demo/chacara-serra.webp',
    'src/features/spaces/demo/salao-vale.webp',
  ]);
  await page.getByLabel('Descrição da imagem 1').fill('Piscina e varanda');
  await page.getByLabel('Descrição da imagem 2').fill('Interior do salão');
  await page
    .getByRole('button', { name: 'Definir imagem 2 como capa' })
    .click();
  await expect(page.getByLabel('Descrição da imagem 1')).toHaveValue(
    'Interior do salão',
  );
  await expectResponsive(page);
  await page.getByRole('button', { name: 'Cadastrar espaço' }).click();
  await expect(
    page
      .getByRole('main')
      .getByRole('status')
      .filter({ hasText: 'Espaço cadastrado' }),
  ).toBeVisible();
  const row = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(row).toContainText('1.230,50');
  await expect(row).toContainText('Inativo');
  await expect(
    row.getByRole('img', { name: 'Interior do salão' }),
  ).toBeVisible();

  await row.getByRole('link', { name: 'Editar ' + name }).click();
  await expect(
    page.getByRole('heading', { name: 'Editar espaço' }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page.getByRole('checkbox', { name: 'Cozinha', exact: true }),
  ).toBeChecked();
  await page.getByRole('checkbox', { name: 'Cozinha', exact: true }).uncheck();
  await page.getByRole('checkbox', { name: 'Piscina', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Espaço ativo' }).check();
  await page.getByRole('button', { name: 'Remover imagem 1' }).click();
  await expect(page.getByLabel('Descrição da imagem 1')).toHaveValue(
    'Piscina e varanda',
  );
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName(
    'Ativar este espaço?',
  );
  await page.getByRole('button', { name: 'Ativar e salvar' }).click();
  await expect(
    page
      .getByRole('main')
      .getByRole('status')
      .filter({ hasText: 'Alterações salvas' }),
  ).toBeVisible();
  await expect(row).toContainText('Ativo');
  await expect(
    row.getByRole('img', { name: 'Piscina e varanda' }),
  ).toBeVisible();

  await page.getByLabel('Busca por nome').fill(name);
  await page.getByLabel('Status', { exact: true }).selectOption('inativos');
  await page.getByRole('button', { name: 'Filtrar' }).click();
  await expect(
    page.getByText('Nenhum espaço encontrado', { exact: true }),
  ).toBeVisible();
  await expectResponsive(page);
  await page.getByRole('link', { name: 'Limpar filtros' }).click();
  await expect(row).toBeVisible();
});

test('isola listagem, consulta, edição e fotos pelos dois proprietários', async ({
  page,
  baseURL,
}) => {
  await page.goto('/login');
  await signIn(page, 'serra');
  await page.goto(listing);
  await expect(
    page.getByRole('heading', { name: 'Chácara Exemplo Serra' }),
  ).toBeVisible();
  await expect(
    page.getByText('Salão Exemplo Vale', { exact: true }),
  ).toHaveCount(0);
  await page.goto(listing + '/' + valeSpace);
  await expect(
    page.getByRole('heading', { name: 'Espaço indisponível' }),
  ).toBeVisible();

  const response = await page.request.get(
    api + '/' + serraSpace + '/images/' + serraImage,
  );
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('no-store');
  expect(response.headers()['content-type']).toBe('image/webp');
  expect(
    (
      await page.request.get(api + '/' + valeSpace + '/images/' + valeImage)
    ).status(),
  ).toBe(404);
  expect(
    (
      await page.request.get(api + '/' + serraSpace + '/images/' + valeImage)
    ).status(),
  ).toBe(404);

  const valid = {
    name: 'Espaço E2E',
    description: 'Descrição fictícia.',
    category: '',
    address: '',
    city: 'Jundiaí',
    state: 'SP',
    capacity: '12',
    price: '130,00',
    usageRules: '',
    isActive: false,
    revision: 'revisão',
    amenityIds: [],
    images: [],
  };
  expect(
    (
      await page.request.patch(api + '/' + valeSpace, {
        headers: { Origin: baseURL! },
        multipart: { space: JSON.stringify(valid) },
      })
    ).status(),
  ).toBe(404);
  expect(
    (
      await page.request.patch(api + '/' + serraSpace, {
        multipart: { space: JSON.stringify(valid) },
      })
    ).status(),
  ).toBe(403);
  const forbiddenOwner = {
    ...valid,
    revision: null,
    ownerId: '10000000-0000-4000-8000-000000000002',
  };
  expect(
    (
      await page.request.post(api, {
        headers: { Origin: baseURL!, 'Idempotency-Key': randomUUID() },
        multipart: { space: JSON.stringify(forbiddenOwner) },
      })
    ).status(),
  ).toBe(400);

  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(
    (
      await page.request.get(api + '/' + serraSpace + '/images/' + serraImage)
    ).status(),
  ).toBe(401);
  await signIn(page, 'vale');
  await page.goto(listing);
  await expect(
    page.getByRole('heading', { name: 'Salão Exemplo Vale' }),
  ).toBeVisible();
  await expect(
    page.getByText('Chácara Exemplo Serra', { exact: true }),
  ).toHaveCount(0);
  expect(
    (
      await page.request.get(api + '/' + valeSpace + '/images/' + valeImage)
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.get(api + '/' + serraSpace + '/images/' + serraImage)
    ).status(),
  ).toBe(404);
});
