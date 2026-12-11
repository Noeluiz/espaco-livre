'use client';

import { CalendarDays } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatCivilDay, parseCivilDay } from '@/lib/civil-date';
import { IconButton } from './button';
import { Input } from './form';

export function DateInput({
  id,
  name,
  defaultValue = '',
  required,
  min,
  max,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  min?: string;
  max?: string;
}) {
  const field = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => formatCivilDay(defaultValue));
  const [error, setError] = useState('');
  const [canOpenPicker, setCanOpenPicker] = useState(false);
  const iso = parseCivilDay(text);

  useEffect(() => {
    const input = field.current;
    const form = input?.form;
    setCanOpenPicker(typeof picker.current?.showPicker === 'function');
    function reset() {
      input?.setCustomValidity('');
      setText(formatCivilDay(defaultValue));
      setError('');
    }
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [defaultValue]);

  function validation(value: string) {
    if (!value) return required ? 'Informe uma data.' : '';
    const date = parseCivilDay(value);
    if (!date) return 'Informe uma data válida no formato DD/MM/AAAA.';
    if (min && date < min)
      return 'Escolha uma data a partir de ' + formatCivilDay(min) + '.';
    if (max && date > max)
      return 'Escolha uma data até ' + formatCivilDay(max) + '.';
    return '';
  }

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="relative min-w-0">
        <Input
          ref={field}
          id={id}
          lang="pt-BR"
          inputMode="numeric"
          autoComplete="off"
          className="min-w-0 pr-12 tabular-nums"
          maxLength={10}
          placeholder="DD/MM/AAAA"
          value={text}
          required={required}
          aria-describedby={
            id + '-date-hint' + (error ? ' ' + id + '-date-error' : '')
          }
          aria-invalid={Boolean(error) || undefined}
          onChange={(event) => {
            const input = event.currentTarget;
            // Numeric mobile keyboards may provide digits only.
            const value = /^\d{3,8}$/u.test(input.value)
              ? [
                  input.value.slice(0, 2),
                  input.value.slice(2, 4),
                  input.value.slice(4),
                ]
                  .filter(Boolean)
                  .join('/')
              : input.value;
            const message = validation(value);
            input.setCustomValidity(message);
            setText(value);
            if (error) setError(message);
          }}
          onBlur={(event) => {
            const message = validation(text);
            event.currentTarget.setCustomValidity(message);
            if (iso) setText(formatCivilDay(iso));
            if (text || error) setError(message);
          }}
          onInvalid={(event) => {
            const message = validation(text);
            event.currentTarget.setCustomValidity(message);
            setError(message);
          }}
        />
        <input
          ref={picker}
          id={id + '-native-picker'}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={iso}
          min={min}
          max={max}
          onChange={(event) => {
            const value = formatCivilDay(event.currentTarget.value);
            const message = validation(value);
            field.current?.setCustomValidity(message);
            setText(value);
            setError(message);
          }}
          className="pointer-events-none absolute inset-y-0 right-0 w-11 opacity-0"
        />
        {canOpenPicker ? (
          <IconButton
            label="Abrir calendário"
            icon={<CalendarDays />}
            size="sm"
            className="absolute top-0.5 right-0.5"
            onClick={() => {
              try {
                picker.current?.showPicker();
              } catch {
                field.current?.focus();
              }
            }}
          />
        ) : (
          <CalendarDays
            aria-hidden="true"
            className="pointer-events-none absolute top-4 right-3 size-4 text-ui-muted"
          />
        )}
      </div>
      <input type="hidden" name={name} value={iso} />
      <span id={id + '-date-hint'} className="sr-only">
        Formato dia, mês e ano.
      </span>
      {error && (
        <span
          id={id + '-date-error'}
          role="alert"
          className="text-xs text-ui-danger"
        >
          {error}
        </span>
      )}
    </div>
  );
}
