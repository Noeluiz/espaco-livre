'use client';

import { ArrowDownLeft, Undo2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Alert } from '@/components/ui/feedback';
import { DateInput } from '@/components/ui/date-input';
import { Input, Label, Select, Textarea } from '@/components/ui/form';
import { formatSpacePrice, priceInReais } from '@/features/spaces/schema';
import { methods, paymentInput, reversalInput } from '../contracts';

const PaymentNotice = createContext<(message: string) => void>(() => undefined);

export function FinancialActions({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState('');
  return (
    <PaymentNotice value={setNotice}>
      {notice && (
        <Alert className="mt-4" title={notice} announce tone="success" />
      )}
      {children}
    </PaymentNotice>
  );
}

export function PaymentDialog({
  id,
  balance,
  today,
  reversal,
}: {
  id: string;
  balance: number;
  today: string;
  reversal?: { id: string; amount: number };
}) {
  const router = useRouter();
  const trigger = useRef<HTMLButtonElement>(null);
  const inFlight = useRef(false);
  const attempt = useRef<{ raw: string; key: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const setNotice = useContext(PaymentNotice);
  const [amount, setAmount] = useState('');
  const title = reversal ? 'Estornar pagamento' : 'Registrar pagamento';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    setFailure('');
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const cents = priceInReais.safeParse(amount);
    const parsed = reversal
      ? reversalInput.safeParse(body)
      : paymentInput.safeParse({
          amountCents: cents.success ? cents.data : undefined,
          method: body.method,
          day: body.day,
          reference: body.reference,
          notes: body.notes,
        });
    if (!reversal && !cents.success) {
      setFailure('Informe um valor em reais, como 250,00.');
      return;
    }
    if (!parsed.success) {
      setFailure(parsed.error.issues[0]?.message ?? 'Revise o formulário.');
      return;
    }
    const raw = JSON.stringify(parsed.data);
    if (attempt.current?.raw !== raw)
      attempt.current = { raw, key: crypto.randomUUID() };
    inFlight.current = true;
    setBusy(true);
    try {
      const response = await fetch(
        '/api/owner/finance/' +
          id +
          '/payments' +
          (reversal ? '/' + reversal.id + '/reverse' : ''),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': attempt.current.key,
          },
          body: raw,
        },
      );
      if (!response.ok) {
        const error = (await response.json()) as { message?: string };
        setFailure(error.message ?? 'Não foi possível registrar a operação.');
        return;
      }
      setNotice(reversal ? 'Pagamento estornado.' : 'Pagamento registrado.');
      setOpen(false);
      setAmount('');
      attempt.current = null;
      router.refresh();
    } catch {
      setFailure(
        'A resposta não chegou. Reenvie os mesmos dados para verificar o lançamento.',
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-2">
      <Button
        ref={trigger}
        size={reversal ? 'sm' : 'md'}
        variant={reversal ? 'outline' : 'primary'}
        disabled={!reversal && balance === 0}
        leadingIcon={reversal ? <Undo2 /> : <ArrowDownLeft />}
        onClick={() => {
          setFailure('');
          setNotice('');
          setOpen(true);
        }}
      >
        {title}
      </Button>
      <Dialog
        title={title}
        description={
          reversal
            ? 'O estorno de ' +
              formatSpacePrice(reversal.amount) +
              ' recompõe o saldo deste controle e preserva o lançamento original.'
            : 'Registre um pagamento já recebido por fora do EspaçoLivre. Saldo disponível de ' +
              formatSpacePrice(balance) +
              '.'
        }
        open={open}
        onOpenChange={(next) => {
          if (!inFlight.current) setOpen(next);
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <form method="post" onSubmit={submit} className="grid min-w-0 gap-3">
          {failure && <Alert title={failure} announce tone="danger" />}
          {reversal ? (
            <div className="grid min-w-0 gap-1">
              <Label htmlFor="finance-reason">Motivo do estorno</Label>
              <Textarea
                id="finance-reason"
                name="reason"
                required
                minLength={3}
                maxLength={500}
              />
            </div>
          ) : (
            <>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-amount">Valor recebido (R$)</Label>
                <div className="flex w-full min-w-0 flex-wrap gap-2">
                  <Input
                    id="finance-amount"
                    className="min-w-0 flex-1"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    inputMode="decimal"
                    required
                    placeholder="0,00"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setAmount((balance / 100).toFixed(2).replace('.', ','))
                    }
                  >
                    Usar saldo
                  </Button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="finance-method">Método</Label>
                  <Select id="finance-method" name="method" defaultValue="pix">
                    {Object.entries(methods).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="finance-day">Data do recebimento</Label>
                  <DateInput
                    id="finance-day"
                    name="day"
                    max={today}
                    defaultValue={today}
                    required
                  />
                </div>
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-reference">Referência opcional</Label>
                <Input
                  id="finance-reference"
                  name="reference"
                  maxLength={100}
                />
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-notes">Observações opcionais</Label>
                <Textarea
                  id="finance-notes"
                  className="min-h-18"
                  name="notes"
                  maxLength={500}
                  rows={2}
                />
              </div>
            </>
          )}
          <Button type="submit" loading={busy}>
            {reversal ? 'Confirmar estorno' : 'Salvar pagamento'}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
