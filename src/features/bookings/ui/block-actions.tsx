'use client';

import { Ban, CalendarPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Alert } from '@/components/ui/feedback';
import { Input, Label, Textarea } from '@/components/ui/form';
import { addDays, bookingHorizon } from '../dates';
import { blockInput } from '../schema';

export function BlockActions({
  spaceId,
  day,
  today,
  block,
}: {
  spaceId: string;
  day: string;
  today: string;
  block?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const retry = useRef<{ payload: string; id: string } | null>(null);
  const title = block ? 'Liberar bloqueio' : 'Bloquear período';
  const last = addDays(today, bookingHorizon - 1);
  const validDay = day >= today && day <= last ? day : today;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError('');
    let payload: string | undefined;
    if (!block) {
      const parsed = blockInput.safeParse({
        ...Object.fromEntries(new FormData(event.currentTarget)),
        spaceId,
      });
      if (!parsed.success) {
        setError(
          parsed.error.issues[0]?.message || 'Revise o período e o motivo.',
        );
        return;
      }
      payload = JSON.stringify(parsed.data);
      if (retry.current?.payload !== payload)
        retry.current = { payload, id: crypto.randomUUID() };
    }
    setSaving(true);
    try {
      const response = block
        ? await fetch('/api/owner/blocks/' + block, { method: 'DELETE' })
        : await fetch('/api/owner/blocks', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Idempotency-Key': retry.current?.id ?? '',
            },
            body: payload,
          });
      if (!response.ok) {
        const failure = (await response.json()) as { message?: string };
        setError(failure.message || 'Não foi possível salvar a alteração.');
        return;
      }
      setFeedback(block ? 'Bloqueio liberado.' : 'Bloqueio criado.');
      retry.current = null;
      setOpen(false);
      router.refresh();
    } catch {
      setError('A resposta não chegou. Tente novamente com os mesmos dados.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-2">
      <Button
        ref={trigger}
        variant={block ? 'outline' : 'primary'}
        leadingIcon={block ? <Ban /> : <CalendarPlus />}
        onClick={() => {
          setError('');
          setOpen(true);
        }}
      >
        {title}
      </Button>
      {feedback && (
        <p className="text-sm text-ui-success" role="status">
          {feedback}
        </p>
      )}
      <Dialog
        title={title}
        description={
          block
            ? 'As datas poderão voltar a receber solicitações se não houver outra ocupação.'
            : 'Selecione o primeiro e o último dia em que o espaço ficará indisponível.'
        }
        open={open}
        onOpenChange={(next) => {
          if (!saving) setOpen(next);
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <form onSubmit={submit} method="post" className="grid gap-4">
          {error && <Alert tone="danger" title={error} announce />}
          {!block && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="block-start">Primeiro dia</Label>
                  <Input
                    id="block-start"
                    name="start"
                    type="date"
                    required
                    min={today}
                    max={last}
                    defaultValue={validDay}
                    className="min-w-0"
                  />
                </div>
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="block-end">Último dia</Label>
                  <Input
                    id="block-end"
                    name="end"
                    type="date"
                    required
                    min={today}
                    max={last}
                    defaultValue={validDay}
                    className="min-w-0"
                  />
                </div>
              </div>
              <div className="grid gap-1">
                <Label htmlFor="block-reason">Motivo</Label>
                <Textarea
                  id="block-reason"
                  name="reason"
                  required
                  minLength={3}
                  maxLength={160}
                  placeholder="Ex.: manutenção do espaço"
                />
              </div>
            </>
          )}
          <Button loading={saving} type="submit">
            {block ? 'Confirmar liberação' : 'Salvar bloqueio'}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
