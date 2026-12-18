import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { addDays, longDay, moveMonth } from '../../src/features/bookings/dates';
import type {
  Availability,
  BookingReply,
} from '../../src/features/bookings/schema';

const fixture = '/espacos/chacara-exemplo-serra';
const api = '/api/catalogo' + fixture;
const origin = 'http://127.0.0.1:3114';
const space = '20000000-0000-4000-8000-000000000001';

async function availability(page: Page) {
  const response = await page.request.get(api + '/disponibilidade');
  expect(response.status()).toBe(200);
  return (await response.json()) as Availability;
}

function firstOpenDay(
  { today, last, unavailable }: Availability,
  offset: number,
  consecutiveDays = 1,
) {
  const blocked = new Set(unavailable);
  for (
    let candidate = addDays(today, offset);
    addDays(candidate, consecutiveDays - 1) <= last;
    candidate = addDays(candidate, 1)
  ) {
    const days = Array.from({ length: consecutiveDays }, (_, index) =>
      addDays(candidate, index),
    );
    if (days.every((day) => !blocked.has(day))) return candidate;
  }
  throw new Error('A base de teste não tem um período livre para a jornada.');
}

async function login(page: Page, account = 'serra@example.test') {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(account);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(process.env.TEST_OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/u);
}

async function canFit(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
}

async function submitApi(
  page: Page,
  day: string,
  name: string,
  key = randomUUID(),
  more = {},
) {
  return page.request.post(api + '/reservas', {
    headers: { origin, 'idempotency-key': key },
    data: {
      start: day,
      end: day,
      fullName: name,
      email: randomUUID() + '@example.test',
      phone: '(11) 00000-0000',
      guests: 25,
      eventType: 'Casamento',
      notes: '',
      ...more,
    },
  });
}

async function selectMonth(page: Page, from: string, to: string) {
  let current = from.slice(0, 7);
  while (current < to.slice(0, 7)) {
    await page
      .getByRole('button', { name: 'Próximo mês', exact: true })
      .click();
    current = moveMonth(current, 1);
  }
}

test('envia solicitação pelos controles públicos e confirma no painel', async ({
  page,
}, info) => {
  test.setTimeout(45_000);
  const mobile = info.project.name.includes('mobile');
  if (mobile) await page.setViewportSize({ width: 390, height: 844 });
  const calendar = await availability(page);
  const { today } = calendar;
  const day = firstOpenDay(calendar, mobile ? 23 : 19, 2);
  const second = addDays(day, 1);
  const name = mobile ? 'Visita Exemplo Mobile' : 'Visita Exemplo Desktop';
  await page.goto(fixture);
  await expect(
    page.getByRole('heading', { name: 'Disponibilidade' }),
  ).toBeVisible();
  await selectMonth(page, today, day);
  const first = page.locator('[data-day="' + day + '"]');
  await expect(first).toHaveAttribute('aria-disabled', 'false');
  await first.focus();
  await page.keyboard.press('Enter');
  const later = page.locator('[data-day="' + second + '"]');
  if (day.slice(0, 7) !== second.slice(0, 7))
    await selectMonth(page, day, second);
  await expect(later).toHaveAttribute('aria-disabled', 'false');
  await later.click();
  await expect(later).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Quantidade de convidados').fill('24');
  await expect(page.getByText(/R\$\s*1\.700,00/)).toBeVisible();
  await page
    .getByRole('button', { name: 'Solicitar reserva', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Solicitar reserva' });
  await dialog.getByLabel('Nome completo').fill(name);
  await dialog
    .getByLabel('E-mail')
    .fill((mobile ? 'mobile' : 'desktop') + '@example.test');
  await dialog.getByLabel('Telefone').fill('(11) 00000-0000');
  await dialog.getByLabel('Tipo de evento').selectOption('Celebração');
  await dialog
    .getByLabel('Observações opcionais')
    .fill('Observação fictícia de teste.');
  await canFit(page);
  await dialog.getByRole('button', { name: 'Enviar solicitação' }).click();
  const receipt = page.getByRole('dialog', { name: 'Solicitação recebida' });
  await expect(receipt.getByText('Guarde sua referência')).toBeVisible();
  const code = receipt.getByText(/^EL-(?:[0-9A-Z]{5}-){4}[0-9A-Z]{6}$/u);
  await expect(code).toBeVisible();
  const reference = await code.innerText();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await receipt.getByRole('button', { name: 'Copiar referência' }).click();
  await expect(receipt.getByRole('status')).toHaveText('Referência copiada.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    reference,
  );
  expect((await availability(page)).unavailable).not.toContain(day);
  await receipt.getByRole('button', { name: 'Voltar ao espaço' }).click();

  await login(page);
  await page
    .getByRole('navigation', { name: 'Painel do proprietário' })
    .getByRole('link', { name: 'Reservas', exact: true })
    .click();
  await page.getByLabel('Referência ou cliente').fill(name);
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/owner/reservations') && response.ok(),
    ),
    page.getByRole('button', { name: 'Buscar reservas' }).click(),
  ]);
  await expect(
    page.getByText('1 reserva encontrada', { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/reservas$/u);
  await page.getByLabel('Referência ou cliente').fill(reference.toLowerCase());
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/owner/reservations') && response.ok(),
    ),
    page.getByRole('button', { name: 'Buscar reservas' }).click(),
  ]);
  await expect(
    page.getByText('1 reserva encontrada', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name, exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/reservas\/[a-f0-9-]+$/u, {
    timeout: 15_000,
  });
  await expect(
    page.getByRole('heading', { name: 'Detalhes da reserva' }),
  ).toBeVisible();
  await expect(page.getByText('Observação fictícia de teste.')).toBeVisible();
  await page.getByText('Referência completa', { exact: true }).click();
  await expect(
    page.getByText(page.url().split('/').at(-1)!, { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Confirmar reserva', exact: true })
    .click();
  await page
    .getByRole('dialog', { name: 'Confirmar reserva' })
    .getByRole('button', { name: 'Confirmar alteração' })
    .click();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Status atualizado para confirmada.' }),
  ).toBeVisible();
  expect((await availability(page)).unavailable).toContain(day);
  await canFit(page);
});

test('protege informações pessoais, recusa valores adulterados e mostra conflito na confirmação', async ({
  page,
}, info) => {
  const calendar = await availability(page);
  const day = firstOpenDay(
    calendar,
    info.project.name.includes('mobile') ? 32 : 29,
  );
  const anonymous = await page.request.patch(
    '/api/owner/reservations/' + randomUUID(),
    {
      headers: { origin },
      data: { status: 'confirmed' },
    },
  );
  expect(anonymous.status()).toBe(401);
  expect(
    (
      await submitApi(page, day, 'Cliente preço', randomUUID(), {
        priceCents: 1,
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await submitApi(page, day, 'Cliente capacidade', randomUUID(), {
        guests: 81,
      })
    ).status(),
  ).toBe(400);
  const a = await submitApi(page, day, 'Amostra Fictícia Um');
  const b = await submitApi(page, day, 'Amostra Fictícia Dois');
  expect(a.status()).toBe(201);
  expect(b.status()).toBe(201);
  const first = (await a.json()) as BookingReply;
  const second = (await b.json()) as BookingReply;
  expect(JSON.stringify(first)).not.toMatch(
    /example\.test|customer|observação/iu,
  );

  await login(page);
  const accepted = await page.request.patch(
    '/api/owner/reservations/' + first.id,
    { headers: { origin }, data: { status: 'confirmed' } },
  );
  expect(accepted.status()).toBe(200);
  await page.goto('/admin/reservas/' + second.id);
  await page
    .getByRole('button', { name: 'Confirmar reserva', exact: true })
    .click();
  const prompt = page.getByRole('dialog', { name: 'Confirmar reserva' });
  await prompt.getByRole('button', { name: 'Confirmar alteração' }).click();
  await expect(prompt.getByRole('alert')).toContainText('permanece pendente');
  await page.keyboard.press('Escape');
  await expect(
    page.getByText('Pendente', { exact: true }).first(),
  ).toBeVisible();
  const publicResponse = await page.request.get(api + '/disponibilidade');
  expect(await publicResponse.text()).not.toMatch(
    /Amostra|example\.test|priceCents|reservationId/u,
  );
});

test('cria e libera bloqueio pelo calendário administrativo', async ({
  page,
}, info) => {
  const calendar = await availability(page);
  const offset = info.project.name.includes('mobile') ? 62 : 51;
  const day = firstOpenDay(calendar, offset);
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 690 });
  await login(page);
  await page.goto(
    '/admin/calendario?espaco=' + space + '&mes=' + day.slice(0, 7),
  );
  await expect(
    page.getByRole('heading', { name: 'Calendário de ocupação' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Bloquear período', exact: true })
    .click();
  const form = page.getByRole('dialog', { name: 'Bloquear período' });
  await form.getByLabel('Primeiro dia').fill(day);
  await form.getByLabel('Último dia').fill(day);
  await form.getByLabel('Motivo').fill('Revisão fictícia de manutenção');
  await canFit(page);
  await form.getByRole('button', { name: 'Salvar bloqueio' }).click();
  await expect(
    page.getByText('Bloqueio criado.', { exact: true }),
  ).toBeVisible();
  expect((await availability(page)).unavailable).toContain(day);
  const button = page.getByRole('button', {
    name: longDay(day) + ', 1 evento',
    exact: true,
  });
  await button.click();
  await expect(
    page.getByRole('heading', { name: 'Revisão fictícia de manutenção' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Liberar bloqueio', exact: true })
    .click();
  await page
    .getByRole('dialog', { name: 'Liberar bloqueio' })
    .getByRole('button', { name: 'Confirmar liberação' })
    .click();
  await expect(
    page.getByText('Nenhum evento neste dia', { exact: true }),
  ).toBeVisible();
  expect((await availability(page)).unavailable).not.toContain(day);
  await canFit(page);
});
