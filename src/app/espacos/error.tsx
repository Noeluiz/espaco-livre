'use client';

import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Container } from '@/components/ui/layout';

export default function CatalogError({ reset }: { reset: () => void }) {
  return (
    <main id="conteudo">
      <Container className="min-h-[65vh] py-14">
        <Alert title="Catálogo indisponível" tone="danger" announce>
          Tente carregar a página novamente.
        </Alert>
        <Button className="mt-4" onClick={reset}>
          Tentar novamente
        </Button>
      </Container>
    </main>
  );
}
