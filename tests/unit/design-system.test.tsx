import { Calendar } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button, IconButton } from '../../src/components/ui/button';
import { Alert } from '../../src/components/ui/feedback';
import {
  Checkbox,
  Input,
  Label,
  Select,
  Textarea,
} from '../../src/components/ui/form';
import { Skeleton, Spinner } from '../../src/components/ui/loading';

describe('Botões do design system', () => {
  it('aplica a ação padrão e a variante explícita em botões nativos', () => {
    const primary = renderToStaticMarkup(<Button>Nova reserva</Button>);
    const danger = renderToStaticMarkup(
      <Button variant="danger" type="submit">
        Cancelar reserva
      </Button>,
    );

    expect(primary).toMatch(
      /<button[^>]*type="button"[^>]*data-variant="primary"/u,
    );
    expect(danger).toMatch(
      /<button[^>]*type="submit"[^>]*data-variant="danger"/u,
    );
  });

  it('bloqueia a ação durante o carregamento e mantém seu nome', () => {
    const loading = renderToStaticMarkup(
      <Button loading>Salvando exemplo</Button>,
    );
    const icon = renderToStaticMarkup(
      <IconButton icon={<Calendar />} label="Abrir calendário" disabled />,
    );

    expect(loading).toMatch(/<button[^>]*disabled=""[^>]*aria-busy="true"/u);
    expect(loading).toContain('Salvando exemplo');
    expect(icon).toMatch(
      /<button[^>]*aria-label="Abrir calendário"[^>]*disabled=""/u,
    );
  });
});

describe('Campos e estados de feedback', () => {
  it('preserva o rótulo e a descrição de erro e distingue o estado de sucesso', () => {
    const html = renderToStaticMarkup(
      <>
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          type="email"
          state="error"
          aria-describedby="email-erro"
        />
        <p id="email-erro">E-mail inválido</p>
        <Textarea id="notas" state="success" />
        <Select id="tipo">
          <option>Chácara</option>
        </Select>
        <Checkbox id="avisos" defaultChecked />
      </>,
    );

    expect(html).toContain('for="email"');
    expect(html).toMatch(
      /<input[^>]*id="email"[^>]*aria-describedby="email-erro"[^>]*aria-invalid="true"/u,
    );
    expect(html).toMatch(/<textarea[^>]*id="notas"[^>]*data-state="success"/u);
    expect(html).toMatch(/<select[^>]*id="tipo"/u);
    expect(html).toMatch(
      /<input[^>]*id="avisos"[^>]*type="checkbox"[^>]*checked=""/u,
    );
  });

  it('anuncia erro urgente e carregamento, e mantém o skeleton decorativo', () => {
    const html = renderToStaticMarkup(
      <>
        <Alert tone="danger" announce title="Horário indisponível" />
        <Spinner label="Carregando reservas" />
        <Skeleton data-testid="placeholder" />
      </>,
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain('role="status"');
    expect(html).toContain('Carregando reservas');
    expect(html).toContain('data-testid="placeholder" aria-hidden="true"');
  });
});
