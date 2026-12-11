'use client';

import { CheckCircle2, Send } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { PrivacyLink } from '@/features/legal/ui/privacy-link';
import { Alert } from '@/components/ui/feedback';
import { Input, Label, Select, Textarea } from '@/components/ui/form';
import { formatSpacePrice } from '@/features/spaces/schema';
import { displayDay, type DateRange } from '../dates';
import { bookingInput, eventTypes, type BookingReply } from '../schema';
import { ReservationReference } from './reservation-reference';

type Failure = {
  message?: string;
  fields?: Record<string, string[] | undefined>;
};

export function BookingRequestDialog({
  draft,
  guests,
  slug,
  open,
  onOpenChange,
  onAvailabilityChange,
  trigger,
}: {
  draft: DateRange;
  guests: number;
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAvailabilityChange: () => void;
  trigger: HTMLButtonElement | null;
}) {
  const retry = useRef<{ payload: string; key: string } | null>(null);
  const submitting = useRef(false);
  const [waiting, setWaiting] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [receipt, setReceipt] = useState<BookingReply | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setFailure(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = bookingInput.safeParse({ ...data, ...draft, guests });
    if (!parsed.success) {
      setFailure({
        message: 'Revise os campos indicados.',
        fields: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    const payload = JSON.stringify(parsed.data);
    if (retry.current?.payload !== payload)
      retry.current = { payload, key: crypto.randomUUID() };
    submitting.current = true;
    setWaiting(true);
    try {
      const response = await fetch(
        '/api/catalogo/espacos/' + slug + '/reservas',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': retry.current.key,
          },
          body: payload,
        },
      );
      if (!response.ok) {
        setFailure((await response.json()) as Failure);
        if (response.status === 409 || response.status === 404)
          onAvailabilityChange();
        return;
      }
      setReceipt((await response.json()) as BookingReply);
    } catch {
      setFailure({
        message:
          'A resposta não chegou. Reenvie os mesmos dados para recuperar a confirmação com segurança.',
      });
    } finally {
      submitting.current = false;
      setWaiting(false);
    }
  }

  const description = receipt
    ? 'O proprietário ainda precisa confirmar o período.'
    : displayDay(draft.start) +
      (draft.end !== draft.start ? ' a ' + displayDay(draft.end) : '') +
      ' · ' +
      guests +
      ' convidados';
  function errorFor(field: string) {
    const message = failure?.fields?.[field]?.[0];
    return (
      message && (
        <p id={'booking-error-' + field} className="text-sm text-ui-danger">
          {message}
        </p>
      )
    );
  }
  function fieldProps(name: string) {
    return {
      'aria-invalid': Boolean(failure?.fields?.[name]?.length) || undefined,
      'aria-describedby': failure?.fields?.[name]?.length
        ? 'booking-error-' + name
        : undefined,
    };
  }

  return (
    <Dialog
      title={receipt ? 'Solicitação recebida' : 'Solicitar reserva'}
      description={description}
      open={open}
      onOpenChange={(next) => {
        if (!submitting.current) onOpenChange(next);
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        trigger?.focus();
      }}
    >
      {receipt ? (
        <div className="grid gap-4">
          <div className="flex items-start gap-3 rounded-ui-panel bg-ui-success-bg p-4 text-ui-success">
            <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold">Guarde sua referência</p>
              <p className="mt-1 text-sm leading-6">
                Informe este código se precisar falar sobre a solicitação.
              </p>
            </div>
          </div>
          <ReservationReference id={receipt.id} />
          <p className="text-sm leading-6 text-ui-muted">
            O espaço ainda precisa aprovar as datas. Nenhum pagamento foi
            cobrado.
          </p>
          <p className="text-sm text-ui-muted">
            {receipt.bookedDays}{' '}
            {receipt.bookedDays === 1 ? 'diária' : 'diárias'} ·{' '}
            {formatSpacePrice(receipt.priceCents)} no total
          </p>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Voltar ao espaço
          </Button>
        </div>
      ) : (
        <form method="post" onSubmit={submit} className="grid gap-3">
          {failure && (
            <Alert
              title={failure.message || 'Revise os dados.'}
              announce
              tone="danger"
            />
          )}
          <div className="grid gap-1">
            <Label htmlFor="booking-name">Nome completo</Label>
            <Input
              id="booking-name"
              name="fullName"
              autoComplete="name"
              required
              minLength={3}
              maxLength={100}
              {...fieldProps('fullName')}
            />
            {errorFor('fullName')}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid min-w-0 gap-1">
              <Label htmlFor="booking-email">E-mail</Label>
              <Input
                id="booking-email"
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={160}
                {...fieldProps('email')}
              />
              {errorFor('email')}
            </div>
            <div className="grid min-w-0 gap-1">
              <Label htmlFor="booking-phone">Telefone</Label>
              <Input
                id="booking-phone"
                type="tel"
                name="phone"
                autoComplete="tel"
                required
                minLength={8}
                maxLength={24}
                {...fieldProps('phone')}
              />
              {errorFor('phone')}
            </div>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="booking-event">Tipo de evento</Label>
            <Select
              id="booking-event"
              name="eventType"
              required
              {...fieldProps('eventType')}
            >
              <option value="">Selecione</option>
              {eventTypes.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
            {errorFor('eventType')}
          </div>
          <div className="grid gap-1">
            <Label htmlFor="booking-notes">Observações opcionais</Label>
            <Textarea
              id="booking-notes"
              name="notes"
              rows={2}
              maxLength={600}
              {...fieldProps('notes')}
            />
            {errorFor('notes')}
          </div>
          <div hidden>
            <input name="website" autoComplete="off" tabIndex={-1} />
          </div>
          <p className="text-xs text-ui-muted">
            O proprietário recebe seus contatos para avaliar a solicitação.
            Evite informar dados sensíveis ou de terceiros nas observações.
            Consulte a <PrivacyLink />.
          </p>
          <Button type="submit" loading={waiting} leadingIcon={<Send />}>
            Enviar solicitação
          </Button>
        </form>
      )}
    </Dialog>
  );
}
