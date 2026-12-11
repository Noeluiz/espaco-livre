'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { reservationReference } from '../reference';

export function ReservationReference({ id }: { id: string }) {
  const code = reservationReference(id);
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Referência copiada.');
    } catch {
      setMessage('Selecione a referência para copiá-la.');
    }
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <code className="rounded-md border border-ui-border bg-ui-surface px-2.5 py-1 text-xs font-semibold wrap-anywhere text-ui-primary sm:text-sm">
          {code}
        </code>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          leadingIcon={message === 'Referência copiada.' ? <Check /> : <Copy />}
          onClick={() => void copy()}
        >
          Copiar referência
        </Button>
      </div>
      <span
        role="status"
        className={message ? 'block text-xs text-ui-muted' : 'sr-only'}
      >
        {message}
      </span>
      <details className="mt-0.5 text-xs text-ui-muted">
        <summary className="ui-focus min-h-8 cursor-pointer rounded-sm py-1.5 font-medium hover:text-ui-primary">
          Referência completa
        </summary>
        <code className="select-all wrap-anywhere">{id}</code>
      </details>
    </div>
  );
}
