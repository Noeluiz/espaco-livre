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
    'Grandes momentos começam no lugar certo.',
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
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toContainText('Imagem 1 de 2');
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

test('remove um filtro ativo preservando a categoria, a ordenação e o mapa', async ({
  page,
}) => {
  await page.goto(
    '/espacos?categoria=chacaras&uf=SP&ordem=maior-preco&vista=mapa',
  );
  const filters = page.getByRole('group', { name: 'Filtros ativos' });
  await filters.getByRole('link', { name: 'Remover filtro SP' }).click();
  await expect(
    filters.getByRole('link', { name: 'Remover filtro Chácaras' }),
  ).toBeVisible();
  await expect(
    filters.getByRole('link', { name: 'Remover filtro Maior preço' }),
  ).toBeVisible();
  await expect(
    filters.getByRole('link', { name: 'Remover filtro SP' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Mapa', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await fits(page);
});

test('a galeria mostra uma única foto e sugere outros espaços publicados', async ({
  page,
}) => {
  await page.goto('/espacos/salao-exemplo-jardim');
  const gallery = page.getByRole('region', { name: 'Galeria de fotos' });
  await expect(gallery.getByRole('img')).toHaveCount(1);
  await gallery.getByRole('button', { name: 'Ampliar foto principal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Fotos do espaço' });
  await expect(dialog).toContainText('Imagem 1 de 1');
  await expect(
    dialog.getByRole('button', { name: 'Próxima foto' }),
  ).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(gallery.getByRole('button')).toBeFocused();
  const similar = page.getByRole('region', { name: 'Espaços semelhantes' });
  await expect(
    similar.getByRole('link', { name: 'Salão Exemplo Vale', exact: true }),
  ).toBeVisible();
  await expect(
    similar.getByRole('link', { name: 'Salão Exemplo Jardim', exact: true }),
  ).toHaveCount(0);
  await fits(page);
});

test('mostra pontos fora da página atual e mantém o mapa acessível ao rolar', async ({
  page,
}, info) => {
  await page.goto('/espacos?vista=mapa');
  const markerChoice = page.getByRole('combobox', {
    name: 'Selecionar espaço no mapa',
  });
  await expect(markerChoice.locator('option')).toHaveCount(10);
  await expect(
    page.getByRole('heading', { name: 'Sítio Boa Colheita', exact: true }),
  ).toHaveCount(0);
  await markerChoice.selectOption('sitio-boa-colheita');
  const preview = page.getByRole('article', {
    name: 'Espaço selecionado no mapa',
  });
  await expect(page.locator('.catalog-map-roads')).toBeAttached();
  await expect(preview).toContainText('Sítio Boa Colheita');
  await expect(
    preview.getByRole('link', { name: 'Ver detalhes' }),
  ).toHaveAttribute('href', /\/espacos\/sitio-boa-colheita/);
  if (!info.project.name.includes('mobile')) {
    await page.evaluate(() => window.scrollBy(0, 840));
    const map = page.getByRole('region', {
      name: 'Mapa interativo de localização aproximada',
    });
    await expect(map).toBeInViewport({ ratio: 0.8 });
  }
  await fits(page);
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
  await expect(preview).toBeInViewport();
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
  const preview = await page.request.get(photo + '?w=480');
  expect(preview.status()).toBe(200);
  expect(preview.headers()['cache-control']).toContain('no-store');
  expect((await preview.body()).length).toBeLessThan(
    (await media.body()).length,
  );
  expect((await page.request.get(photo + '?w=9999')).status()).toBe(400);
  expect((await page.request.get('/espacos/area-exemplo-ipe')).status()).toBe(
    404,
  );
  expect((await page.request.get('/espacos/slug-inexistente')).status()).toBe(
    404,
  );
  expect(
    (
      await page.request.get(
        '/api/catalogo/espacos/area-exemplo-ipe/fotos/50000000-0000-4000-8000-000000000001?w=480',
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

test('monta e desmonta o mapa após redimensionar sem erros do Leaflet', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  await page.goto(fixture);
  const map = page.getByRole('region', {
    name: 'Mapa interativo de localização aproximada',
  });
  for (const width of [320, 768, 390]) {
    await page.getByRole('button', { name: 'Mostrar mapa' }).click();
    await expect(map.getByText(/R\$\s*850/)).toBeVisible();
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole('button', { name: 'Aproximar mapa' }).click();
    await page.getByRole('button', { name: 'Ocultar mapa' }).click();
    await expect(map).toHaveCount(0);
  }
  await page.getByRole('link', { name: 'Voltar ao catálogo' }).click();
  await expect(
    page.getByRole('heading', { name: 'Explore espaços' }),
  ).toBeVisible();
  await fits(page);
  expect(errors).toEqual([]);
});
