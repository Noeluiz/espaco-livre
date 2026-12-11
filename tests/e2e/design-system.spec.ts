import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const response = await page.goto('/design-system');
  expect(response?.status()).toBe(200);
});

test('apresenta os exemplos sem rolagem lateral da página', async ({
  page,
}) => {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Design system' }),
  ).toBeVisible();
  const sections = page.getByRole('navigation', {
    name: 'Seções do design system',
  });
  for (const title of [
    'Identidade visual',
    'Tipografia',
    'Botões',
    'Formulários',
    'Indicadores de status',
    'Cards',
    'Tabelas',
    'Feedback',
    'Componentes interativos',
  ]) {
    await expect(
      sections.getByRole('link', { name: title, exact: true }),
    ).toHaveAttribute('href', /^#/u);
    await expect(
      page.getByRole('heading', { level: 2, name: title, exact: true }),
    ).toBeAttached();
  }
  const hasHorizontalScroll = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalScroll).toBe(false);

  const table = page.getByRole('table', { name: 'Reservas de exemplo' });
  await table.scrollIntoViewIfNeeded();
  await expect(
    table.getByRole('columnheader', { name: 'Status' }),
  ).toBeInViewport({
    ratio: 1,
  });
  await expect(
    table.getByRole('rowheader', { name: 'Chácara Horizonte' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Próxima página' }).click();
  await expect(
    page.getByRole('button', { name: 'Página 2', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    table.getByRole('rowheader', { name: 'Sítio Boa Vista' }),
  ).toBeVisible();

  const next = page.getByRole('button', { name: 'Próxima página' });
  await next.press('Enter');
  const finalPage = page.getByRole('button', { name: 'Página 3', exact: true });
  await expect(finalPage).toHaveAttribute('aria-current', 'page');
  await expect(next).toBeDisabled();
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(finalPage).toHaveAttribute('aria-current', 'page');
});

test('associa rótulos e descrições aos campos e apresenta carregamento', async ({
  page,
}) => {
  const email = page.getByRole('textbox', { name: 'E-mail para contato' });
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(
    'Informe um e-mail completo.',
  );

  const name = page.getByRole('textbox', { name: 'Nome do espaço' });
  await expect(name).toHaveAttribute('data-state', 'success');
  await name.fill('Sítio Boa Vista');
  await expect(name).toHaveValue('Sítio Boa Vista');

  const spaceType = page.getByRole('combobox', { name: 'Tipo de espaço' });
  await spaceType.selectOption('salao');
  await expect(spaceType).toHaveValue('salao');

  const notifications = page.getByRole('checkbox', {
    name: 'Receber avisos sobre reservas',
  });
  await notifications.focus();
  await page.keyboard.press('Space');
  await expect(notifications).not.toBeChecked();
  await expect(
    page.getByRole('textbox', { name: 'Código interno' }),
  ).toBeDisabled();

  const saving = page.getByRole('button', { name: 'Salvando exemplo' });
  await expect(saving).toBeDisabled();
  await expect(saving).toHaveAttribute('aria-busy', 'true');
  await expect(
    page.getByRole('region', { name: 'Feedback' }).getByRole('status'),
  ).toContainText('Carregando reservas');
});

test('abre o diálogo pelo teclado, mantém o foco e devolve ao gatilho', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Abrir diálogo' });
  await trigger.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', {
    name: 'Revisar reserva de exemplo',
  });
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Fechar diálogo' });
  const finish = dialog.getByRole('button', { name: 'Concluir revisão' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(finish).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await finish.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('navega pelo menu com setas e aplica a seleção pelo teclado', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Abrir menu de ações' });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.press('Enter');
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(
    menu.getByRole('menuitem', { name: 'Mostrar data' }),
  ).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(
    menu.getByRole('menuitem', { name: 'Mostrar local' }),
  ).toBeFocused();
  await expect(
    menu.getByRole('menuitem', { name: 'Compartilhar' }),
  ).toBeDisabled();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expect(
    page
      .getByRole('region', { name: 'Componentes interativos' })
      .getByRole('status'),
  ).toHaveText('Chácara Horizonte, Atibaia, SP.');
  await expect(trigger).toBeFocused();
});
