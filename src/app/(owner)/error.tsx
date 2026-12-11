'use client';

import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Container } from '@/components/ui/layout';

export default function OwnerAreaError({ reset }: { reset: () => void }) {
  return (
    <main>
      <Container size="content" className="pt-10">
        <Alert tone="danger" title="Área do proprietário indisponível" announce>
          Tente novamente em instantes.
        </Alert>
        <Button onClick={reset} className="mt-4">
          Tentar novamente
        </Button>
      </Container>
    </main>
  );
}
