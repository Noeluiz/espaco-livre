import { expect, test, type Page } from '@playwright/test';

const fixture = '/espacos/chacara-exemplo-serra';
const photo =
  '/api/catalogo/espacos/chacara-exemplo-serra/fotos/50000000-0000-4000-8000-000000000001';

async function fits(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
}

test('busca pública, detalhes, galeria e retorno preservam os filtros', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Encontre o espaço certo',
  );
  await page.getByLabel('Localização', { exact: true }).fill('Campinas');
  await page.getByLabel('Categoria', { exact: true }).selectOption('chacaras');
  await page.getByLabel('Convidados', { exact: true }).fill('60');
  await page.getByRole('button', { name: 'Buscar espaços' }).click();
  await expect(page.getByText('1 espaço encontrado')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('convidados')).toBe('60');
  expect(new URL(page.url()).searchParams.get('categoria')).toBe('chacaras');
  await fits(page);

  await page
    .getByRole('link', { name: 'Chácara Exemplo Serra', exact: true })
    .click();
  await expect(page).toHaveTitle(/Chácara Exemplo Serra/);
  await expect(
    page.getByRole('heading', { name: 'Chácara Exemplo Serra', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Piscina', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Regras de utilização' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ampliar foto principal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Fotos do espaço' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Próxima foto' }).click();
  await expect(dialog).toContainText('Imagem 2 de 2');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Ampliar foto principal' }),
  ).toBeFocused();
  await fits(page);

  await page.getByRole('link', { name: 'Voltar ao catálogo' }).click();
  await expect(page.getByLabel('Nome ou localização')).toHaveValue('Campinas');
  await expect(page.getByLabel('Capacidade mínima')).toHaveValue('60');
});

test('combina filtros, pagina resultados e apresenta busca vazia', async ({
  page,
}) => {
  await page.goto(
    '/espacos?uf=SP&min=800&max=1200&comodidade=piscina&ordem=maior-preco',
  );
  await expect(page.getByText('1 espaço encontrado')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Chácara Exemplo Serra' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Área Exemplo Ipê' }),
  ).toHaveCount(0);
  await page.goto('/espacos?ordem=menor-preco');
  await page.getByRole('link', { name: 'Próxima' }).click();
  await expect(page.getByText('Página 2 de 2')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('ordem')).toBe('menor-preco');
  await page.goto('/espacos?q=resultado-inexistente');
  await expect(page.getByText('Nenhum espaço encontrado')).toBeVisible();
  await fits(page);
});

test('sincroniza mapa e lista, exclui pontos ausentes e mantém resultados sem cartografia', async ({
  page,
}) => {
  await page.goto('/espacos?uf=SP');
  await page.getByRole('link', { name: 'Mapa', exact: true }).click();
  expect(new URL(page.url()).searchParams.get('uf')).toBe('SP');
  const map = page.getByRole('region', {
    name: 'Mapa interativo de localização aproximada',
  });
  const pin = map.getByRole('button', {
    name: /Selecionar Chácara Exemplo Serra/,
  });
  await expect(pin).toBeVisible();
  await expect(
    map.getByRole('button', { name: /Selecionar Salão Exemplo Vale/ }),
  ).toHaveCount(0);
  await pin.click();
  const preview = page.getByRole('article', {
    name: 'Espaço selecionado no mapa',
  });
  await expect(preview).toContainText('Chácara Exemplo Serra');
  const jardim = page.getByRole('article').filter({
    has: page.getByRole('heading', { name: 'Jardim do Cedro', exact: true }),
  });
  await jardim
    .getByRole('button', { name: 'Localizar Jardim do Cedro no mapa' })
    .click();
  await expect(preview).toContainText('Jardim do Cedro');
  await expect(
    map.getByRole('button', { name: /Selecionar Jardim do Cedro/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await map
    .locator('..')
    .getByRole('button', { name: 'Aproximar mapa' })
    .click();
  await fits(page);
  await page.route('**/maps/brasil.geojson', (route) => route.abort());
  await page.goto('/espacos?uf=SP&vista=mapa');
  await expect(page.getByText(/Base cartográfica indisponível/)).toBeVisible();
  await expect(pin).toBeVisible();
  await page.getByRole('link', { name: 'Lista', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Chácara Exemplo Serra' }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get('uf')).toBe('SP');
});

test('serve apenas os detalhes e as fotos publicados sem sessão', async ({
  page,
}) => {
  const details = await page.request.get(fixture);
  expect(details.status()).toBe(200);
  expect(await details.text()).not.toMatch(
    /serra@example\.test|\.local\/space-images|auth_sessions|owner_id/,
  );
  const media = await page.request.get(photo);
  expect(media.status()).toBe(200);
  expect(media.headers()['content-type']).toBe('image/webp');
  expect(media.headers()['cache-control']).toContain('no-store');
  expect((await page.request.get('/espacos/area-exemplo-ipe')).status()).toBe(
    404,
  );
  expect((await page.request.get('/espacos/slug-inexistente')).status()).toBe(
    404,
  );
  expect(
    (
      await page.request.get(
        '/api/catalogo/espacos/area-exemplo-ipe/fotos/50000000-0000-4000-8000-000000000001',
      )
    ).status(),
  ).toBe(404);
  expect(
    (
      await page.request.get(
        '/api/owner/spaces/20000000-0000-4000-8000-000000000001/images/50000000-0000-4000-8000-000000000001',
      )
    ).status(),
  ).toBe(401);
});
