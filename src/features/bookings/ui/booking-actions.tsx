'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Alert } from '@/components/ui/feedback';
import { statusLabels, transitions, type BookingStatus } from '../schema';

const actions = {
  confirmed: 'Confirmar reserva',
  rejected: 'Recusar solicitação',
  cancelled: 'Cancelar reserva',
  completed: 'Concluir reserva',
  pending: 'Marcar como pendente',
};
const details = {
  confirmed: 'O período será ocupado caso continue disponível.',
  rejected: 'A solicitação será encerrada e seu histórico será preservado.',
  cancelled: 'A reserva será encerrada e a ocupação vinculada será liberada.',
  completed: 'O período ocupado será preservado no histórico.',
  pending: 'A reserva voltará para análise.',
};

export function BookingActions({
  id,
  status,
  ended,
}: {
  id: string;
  status: BookingStatus;
  ended: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<BookingStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const focused = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  async function save() {
    if (!selected || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/owner/reservations/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selected }),
      });
      if (!response.ok) {
        const failure = (await response.json()) as { message?: string };
        setError(failure.message || 'Não foi possível alterar a reserva.');
        return;
      }
      setFeedback(
        'Status atualizado para ' + statusLabels[selected].toLowerCase() + '.',
      );
      setSelected(null);
      router.refresh();
    } catch {
      setError(
        'A resposta não chegou. Você pode confirmar a mesma ação novamente.',
      );
    } finally {
      setBusy(false);
    }
  }

  const available = transitions[status].filter((item) =>
    item === 'completed' ? ended : item === 'confirmed' ? !ended : true,
  );
  return (
    <section className="grid gap-3" aria-labelledby="booking-actions">
      <h2
        id="booking-actions"
        ref={heading}
        tabIndex={-1}
        className="text-xl font-bold tracking-tight"
      >
        Gerenciar reserva
      </h2>
      {feedback && <Alert title={feedback} tone="success" announce />}
      {available.length ? (
        <div className="flex flex-wrap gap-2">
          {available.map((item) => (
            <Button
              key={item}
              variant={item === 'confirmed' ? 'primary' : 'outline'}
              onClick={(event) => {
                focused.current = event.currentTarget;
                setSelected(item);
                setError('');
              }}
            >
              {actions[item]}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-ui-muted">Esta reserva já foi encerrada.</p>
      )}
      {selected && (
        <Dialog
          title={actions[selected]}
          description={details[selected]}
          open
          onOpenChange={(next) => {
            if (!next && !busy) setSelected(null);
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (focused.current?.isConnected) focused.current.focus();
            else heading.current?.focus();
          }}
          actions={
            <Button loading={busy} onClick={save}>
              Confirmar alteração
            </Button>
          }
        >
          {error && <Alert title={error} tone="danger" announce />}
        </Dialog>
      )}
    </section>
  );
}
