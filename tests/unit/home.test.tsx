import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeView } from '../../src/features/catalog/ui/home-view';

describe('Página inicial', () => {
  it('apresenta a marca, uma proposta para eventos e a busca pública', () => {
    const html = renderToStaticMarkup(<HomeView facets={null} spaces={[]} />);

    expect(html).toMatch(
      /<h1\b[^>]*>Encontre o espaço certo para seu próximo evento\.<\/h1>/u,
    );
    expect(html).toContain('EspaçoLivre');
    expect(html).toContain('action="/espacos"');
  });
});
