import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Home from '../../src/app/page';

describe('Página inicial', () => {
  it('apresenta a marca no título principal e informa o estado do projeto', () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).toMatch(/<h1\b[^>]*>EspaçoLivre<\/h1>/u);
    expect(html).toContain('Projeto em desenvolvimento');
  });
});
