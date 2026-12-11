import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from '../support/portal-browser';

const origin = 'http://127.0.0.1:3114';
const other = '40000000-0000-4000-8000-000000000005';
const serraSpace = '20000000-0000-4000-8000-000000000001';

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill('serra@example.test');
  await page
    .getByLabel('Senha', { exact: true })
    .fill(process.env.TEST_OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/u);
}
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
}
async function pay(page: Page, value: string) {
  await page
    .getByRole('button', { name: 'Registrar pagamento', exact: true })
    .click();
  const modal = page.getByRole('dialog', { name: 'Registrar pagamento' });
  await modal.getByLabel('Valor recebido (R$)').fill(value);
  await modal.getByLabel('Referência opcional').fill('Lançamento fictício E2E');
  await modal.getByRole('button', { name: 'Salvar pagamento' }).click();
  return modal;
}

test.describe('datas brasileiras', () => {
  test.use({ locale: 'en-US' });
  test('valida a apresentação DD/MM/AAAA e envia apenas a data civil em ISO', async ({
    page,
  }) => {
    await login(page);
    await page.getByLabel('Período', { exact: true }).selectOption('custom');
    const start = page.getByLabel('Data inicial');
    const end = page.getByLabel('Data final');
    await expect(start).toHaveValue(/^\d{2}\/\d{2}\/\d{4}$/u);
    await start.fill('31/02/2026');
    await end.focus();
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      'Informe uma data válida',
    );
    await expect(start).toHaveAttribute('aria-invalid', 'true');
    await start.fill('01022001');
    await expect(start).toHaveValue('01/02/2001');
    await end.fill('04/02/2001');
    await page
      .getByRole('button', { name: 'Aplicar filtros', exact: true })
      .click();
    await expect(page).toHaveURL(/start=2001-02-01&end=2001-02-04/u);
    await expect(
      page.getByText('01/02/2001 a 04/02/2001', { exact: true }),
    ).toBeVisible();
  });
});

test('registra parcial e integral, orienta excesso de saldo e preserva estorno no histórico', async ({
  page,
}, info) => {
  test.setTimeout(45_000);
  const mobile = info.project.name.includes('mobile');
  if (mobile) await page.setViewportSize({ width: 320, height: 690 });
  const id = '40000000-0000-4000-8000-00000000000' + (mobile ? '3' : '1');
  await login(page);
  await page.goto('/admin/financeiro/' + id);
  await expect(
    page.getByRole('heading', { name: 'Financeiro da reserva' }),
  ).toBeVisible();
  const failed = await pay(page, '850,01');
  await expect(failed.getByRole('alert')).toContainText(
    'excede o saldo restante',
  );
  await fits(page);
  await failed.getByLabel('Valor recebido (R$)').fill('250,00');
  await failed.getByRole('button', { name: 'Salvar pagamento' }).click();
  await expect(page.getByText('Parcial', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Pagamento registrado.' }),
  ).toBeVisible();
  await expect(page.getByText(/R\$\s*600,00/)).toBeVisible();
  await pay(page, '600,00');
  await expect(page.getByText('Quitada', { exact: true })).toBeVisible();
  await page
    .getByRole('button', { name: 'Estornar pagamento', exact: true })
    .first()
    .click();
  const reverse = page.getByRole('dialog', { name: 'Estornar pagamento' });
  await reverse
    .getByLabel('Motivo do estorno')
    .fill('Conferência fictícia do lançamento');
  await reverse.getByRole('button', { name: 'Confirmar estorno' }).click();
  await expect(
    page.getByText('Conferência fictícia do lançamento'),
  ).toBeVisible();
  await expect(page.getByText('Parcial', { exact: true })).toBeVisible();
  await expect(page.getByText('Estornado', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Pagamento estornado.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Pagamento registrado.' }),
  ).toHaveCount(0);
  await fits(page);
});

test('filtra o painel, apresenta estados vazios e protege exportação e titularidade', async ({
  page,
}, info) => {
  test.setTimeout(45_000);
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 390, height: 844 });
  const unauthorized = await page.request.post('/api/owner/finance/export', {
    headers: { origin },
    data: {},
  });
  expect(unauthorized.status()).toBe(401);
  await login(page);
  await expect(
    page.getByRole('heading', { name: 'Evolução financeira' }),
  ).toBeVisible({ timeout: 15_000 });
  await page.getByLabel('Período', { exact: true }).selectOption('custom');
  await page.getByLabel('Data inicial').fill('2001-02-01');
  await page.getByLabel('Data final').fill('2001-02-04');
  await page.getByLabel('Espaço', { exact: true }).selectOption(serraSpace);
  await page
    .getByRole('button', { name: 'Aplicar filtros', exact: true })
    .click();
  await expect(
    page.getByText('Nenhum valor recebido ou previsto neste período.'),
  ).toBeVisible();
  await expect(
    page.getByText('Nenhuma próxima reserva', { exact: true }),
  ).toBeVisible();
  await fits(page);

  const forbidden = await page.request.post(
    '/api/owner/finance/' + other + '/payments',
    {
      headers: { origin, 'Idempotency-Key': randomUUID() },
      data: { amountCents: 100, method: 'pix', day: '2026-01-01' },
    },
  );
  expect(forbidden.status()).toBe(404);
  await page.goto('/admin/financeiro');
  await page
    .getByRole('button', { name: 'Movimentações', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Movimentações', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('espaco-livre-financeiro.csv');
  const csv = await readFile((await download.path())!, 'utf-8');
  expect(csv).toContain('Valor (centavos)');
  expect(csv).toContain('EXEMPLO-SINAL-01');
  expect(csv).not.toContain('EXEMPLO-QUITACAO-02');
  await expect(page.getByText('CSV exportado.')).toBeVisible();
  await fits(page);
});
