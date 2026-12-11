'use client';

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Input, Label } from '@/components/ui/form';
import { Card } from '@/components/ui/layout';
import { Spinner } from '@/components/ui/loading';
import { formatSpacePrice } from '@/features/spaces/schema';
import {
  addDays,
  daysBetween,
  displayDay,
  displayMonth,
  longDay,
  maximumDays,
  moveMonth,
  type DateRange,
} from '../dates';
import type { Availability } from '../schema';
import { CalendarGrid } from './calendar-grid';
import { BookingRequestDialog } from './request-dialog';

export function BookingPanel({
  slug,
  capacity,
  priceCents,
  initialMonth,
}: {
  slug: string;
  capacity: number;
  priceCents: number;
  initialMonth: string;
}) {
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [month, setMonth] = useState(initialMonth);
  const [refresh, setRefresh] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<DateRange | null>(null);
  const [anchor, setAnchor] = useState<string | null>(null);
  const [guests, setGuests] = useState('');
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const update = useCallback(() => setRefresh((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setFailed(false);
      try {
        const result = await fetch(
          '/api/catalogo/espacos/' + slug + '/disponibilidade',
          {
            cache: 'no-store',
            signal: controller.signal,
          },
        );
        if (!result.ok) throw new Error('Disponibilidade indisponível');
        const next = (await result.json()) as Availability;
        if (controller.signal.aborted) return;
        setAvailability(next);
        setMonth((current) =>
          current >= next.today.slice(0, 7) ? current : next.today.slice(0, 7),
        );
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [slug, refresh]);

  const busy = new Set(availability?.unavailable);
  const unavailable = (day: string) =>
    !availability ||
    day < availability.today ||
    day > availability.last ||
    busy.has(day);
  const days = range ? daysBetween(range.start, range.end) + 1 : 0;
  const selectionValid = Boolean(
    range &&
    !Array.from({ length: days }, (_, index) =>
      addDays(range.start, index),
    ).some(unavailable),
  );
  const guestCount = Number(guests);
  const guestsValid =
    Number.isInteger(guestCount) && guestCount > 0 && guestCount <= capacity;

  function choose(day: string) {
    if (loading || failed || unavailable(day)) return;
    setMessage('');
    if (!anchor) {
      setAnchor(day);
      setRange({ start: day, end: day });
      return;
    }
    const [start, end] = [anchor, day].sort();
    const count = daysBetween(start, end) + 1;
    if (
      count > maximumDays ||
      Array.from({ length: count }, (_, index) => addDays(start, index)).some(
        unavailable,
      )
    ) {
      setMessage(
        'Escolha até 30 diárias consecutivas sem datas indisponíveis.',
      );
      return;
    }
    setRange({ start, end });
    setAnchor(null);
  }

  function navigate(step: number) {
    setMonth(moveMonth(month, step));
    update();
  }

  function focusDay(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
      event.key
    ];
    if (!shift) return;
    event.preventDefault();
    const next = addDays(day, shift);
    calendar.current
      ?.querySelector<HTMLButtonElement>('[data-day="' + next + '"]')
      ?.focus();
  }

  return (
    <Card
      id="disponibilidade"
      tabIndex={-1}
      className="order-first grid scroll-mt-4 gap-4 border-t-4 !border-t-ui-primary !p-4 sm:!p-5 lg:top-4 lg:order-none lg:row-start-1 lg:col-start-2 [@media(min-height:940px)]:lg:sticky"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3">
        <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <CalendarDays className="size-5 text-ui-primary" aria-hidden="true" />{' '}
          Disponibilidade
        </h2>
        <p className="text-ui-primary">
          <strong className="text-xl tracking-tight tabular-nums">
            {formatSpacePrice(priceCents)}
          </strong>{' '}
          <span className="text-sm text-ui-muted">por diária</span>
        </p>
      </div>
      <div
        className="border-y border-ui-border py-3"
        ref={calendar}
        aria-busy={loading}
      >
        <div className="mb-2 flex items-center justify-between gap-1">
          <IconButton
            size="sm"
            icon={<ChevronLeft />}
            label="Mês anterior"
            disabled={!availability || month <= availability.today.slice(0, 7)}
            onClick={() => navigate(-1)}
          />
          <p
            className="text-center text-sm font-semibold capitalize"
            aria-live="polite"
          >
            {displayMonth(month)}
          </p>
          <IconButton
            size="sm"
            icon={<ChevronRight />}
            label="Próximo mês"
            disabled={!availability || month >= availability.last.slice(0, 7)}
            onClick={() => navigate(1)}
          />
        </div>
        {failed ? (
          <Alert
            tone="danger"
            title="Disponibilidade temporariamente indisponível."
            announce
          />
        ) : (
          <CalendarGrid
            month={month}
            renderDay={(day) => {
              const off = unavailable(day);
              const selected =
                range !== null && day >= range.start && day <= range.end;
              return (
                <button
                  key={day}
                  data-day={day}
                  type="button"
                  aria-disabled={off || loading}
                  aria-pressed={selected}
                  aria-label={
                    longDay(day) + (off && availability ? ', indisponível' : '')
                  }
                  onClick={() => choose(day)}
                  onKeyDown={(event) => focusDay(event, day)}
                  className={
                    'ui-focus min-h-10 min-w-0 rounded-md text-xs font-semibold tabular-nums sm:min-h-11 ' +
                    (off
                      ? 'cursor-not-allowed bg-ui-disabled text-ui-muted line-through '
                      : 'cursor-pointer hover:bg-ui-selected ') +
                    (selected && !off
                      ? day === range?.start || day === range?.end
                        ? 'bg-ui-primary text-ui-on-primary hover:bg-ui-primary'
                        : 'bg-ui-selected text-ui-primary'
                      : '')
                  }
                >
                  {Number(day.slice(-2))}
                </button>
              );
            }}
          />
        )}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
          <span className="text-xs text-ui-muted">
            {loading ? (
              <span role="status" className="inline-flex items-center gap-1">
                <Spinner size="sm" /> Atualizando
              </span>
            ) : (
              'Datas riscadas estão indisponíveis.'
            )}
          </span>
          <IconButton
            size="sm"
            variant="ghost"
            icon={<RefreshCw />}
            label="Atualizar disponibilidade"
            disabled={loading}
            onClick={update}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <p className="text-sm leading-snug text-ui-muted" aria-live="polite">
          {range
            ? displayDay(range.start) +
              (range.start === range.end ? '' : ' a ' + displayDay(range.end))
            : 'Escolha o primeiro e o último dia do evento.'}
        </p>
        {range && (
          <Button
            size="sm"
            variant="ghost"
            className="justify-self-start"
            onClick={() => {
              setRange(null);
              setAnchor(null);
              setMessage('');
            }}
          >
            Limpar datas
          </Button>
        )}
        {message && (
          <p role="alert" className="text-sm text-ui-danger">
            {message}
          </p>
        )}
        {range && availability && !selectionValid && (
          <p role="alert" className="text-sm text-ui-danger">
            O período selecionado ficou indisponível.
          </p>
        )}
        <Label htmlFor="booking-guests">Quantidade de convidados</Label>
        <Input
          id="booking-guests"
          type="number"
          min={1}
          max={capacity}
          value={guests}
          onChange={(event) => setGuests(event.target.value)}
          placeholder={'Até ' + capacity + ' pessoas'}
          aria-invalid={(guests !== '' && !guestsValid) || undefined}
        />
      </div>
      <div className="grid gap-2 rounded-ui-control bg-ui-subtle p-3 text-sm">
        <p className="flex flex-wrap justify-between gap-1 text-ui-muted">
          <span>
            {days} {days === 1 ? 'diária' : 'diárias'}
          </span>
          <span>{formatSpacePrice(priceCents)} por dia</span>
        </p>
        <p className="flex flex-wrap justify-between gap-1 font-bold text-ui-primary">
          <span>Total estimado</span>
          <span>{days ? formatSpacePrice(priceCents * days) : '—'}</span>
        </p>
      </div>
      <Button
        ref={trigger}
        type="button"
        disabled={!selectionValid || !guestsValid || failed || loading}
        onClick={() => setOpen(true)}
      >
        Solicitar reserva
      </Button>
      <p className="text-center text-xs leading-5 text-ui-muted">
        A solicitação depende da confirmação do proprietário.
      </p>
      {range && (
        <BookingRequestDialog
          key={range.start + '/' + range.end + '/' + guests}
          open={open}
          onOpenChange={setOpen}
          slug={slug}
          guests={guestCount}
          draft={range}
          trigger={trigger.current}
          onAvailabilityChange={update}
        />
      )}
    </Card>
  );
}
