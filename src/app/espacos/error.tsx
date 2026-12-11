'use client';

import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Container } from '@/components/ui/layout';

export default function CatalogError({ reset }: { reset: () => void }) {
  return (
    <main id="conteudo" tabIndex={-1}>
      <Container className="min-h-[65vh] py-14">
        <h1 className="mb-4 font-display text-4xl tracking-tight">
          Catálogo indisponível
        </h1>
        <Alert
          title="Os espaços não puderam ser carregados"
          tone="danger"
          announce
        >
          Tente carregar a página novamente.
        </Alert>
        <Button className="mt-4" onClick={reset}>
          Tentar novamente
        </Button>
      </Container>
    </main>
  );
}
