'use client';

import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { AdminFrame } from '../admin-frame';

export default function CalendarError({ reset }: { reset: () => void }) {
  return (
    <AdminFrame section="calendar">
      <Alert
        tone="danger"
        title="Não foi possível carregar o calendário."
        announce
      >
        <Button type="button" className="mt-3" onClick={reset}>
          Tentar novamente
        </Button>
      </Alert>
    </AdminFrame>
  );
}
