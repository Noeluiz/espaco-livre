'use client';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { AdminFrame } from '../admin-frame';

export default function FinanceError({ reset }: { reset: () => void }) {
  return (
    <AdminFrame section="finance">
      <Alert
        title="Não foi possível carregar o financeiro."
        tone="danger"
        announce
      >
        <Button className="mt-2" onClick={reset}>
          Tentar novamente
        </Button>
      </Alert>
    </AdminFrame>
  );
}
