'use client';

import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { AdminFrame } from '../admin-frame';

export default function BookingError({ reset }: { reset: () => void }) {
  return (
    <AdminFrame section="bookings">
      <Alert
        tone="danger"
        title="Não foi possível carregar as reservas."
        announce
      >
        <Button type="button" className="mt-3" onClick={reset}>
          Tentar novamente
        </Button>
      </Alert>
    </AdminFrame>
  );
}
