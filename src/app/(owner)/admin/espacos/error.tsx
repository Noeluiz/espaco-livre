'use client';

import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { AdminFrame } from '../admin-frame';

export default function SpacesError({ reset }: { reset: () => void }) {
  return (
    <AdminFrame section="spaces">
      <Alert title="Gestão de espaços indisponível" tone="danger" announce>
        Tente carregar a página novamente.
      </Alert>
      <Button className="mt-4" onClick={reset}>
        Tentar novamente
      </Button>
    </AdminFrame>
  );
}
