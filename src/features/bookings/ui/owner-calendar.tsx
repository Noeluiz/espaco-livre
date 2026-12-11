'use client';

import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { Label, Select } from '@/components/ui/form';
import { Card } from '@/components/ui/layout';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { displayDay, displayMonth, longDay, moveMonth } from '../dates';
import type { CalendarEvent } from '../owner';
import { statusLabels } from '../schema';
import { BlockActions } from './block-actions';
import { CalendarGrid } from './calendar-grid';

const eventTypes = {
  pending: {
    label: statusLabels.pending,
    tone: 'warning',
    dot: 'bg-ui-warning',
  },
  confirmed: {
    label: statusLabels.confirmed,
    tone: 'success',
    dot: 'bg-ui-success',
  },
  manual: { label: 'Bloqueio manual', tone: 'neutral', dot: 'bg-ui-fg' },
  completed: { label: statusLabels.completed, tone: 'info', dot: 'bg-ui-info' },
} as const;

export function OwnerCalendar({
  month,
  spaceId,
  events,
  spaces,
  today,
}: {
  month: string;
  spaceId: string;
  today: string;
  events: CalendarEvent[];
  spaces: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [day, setDay] = useState(
    today.startsWith(month) ? today : month + '-01',
  );
  const dayEvents = (date: string) =>
    events.filter((item) => date >= item.start && date <= item.end);
  const selected = dayEvents(day);
  const href = (space: string, month: string) =>
    '/admin/calendario?' + new URLSearchParams({ espaco: space, mes: month });

  return (
    <>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-ui-panel border border-ui-border bg-ui-surface p-3 shadow-ui-panel sm:p-4">
        <div className="grid w-full max-w-xs gap-1">
          <Label htmlFor="calendar-space">Espaço</Label>
          <Select
            id="calendar-space"
            value={spaceId}
            onChange={(event) => router.push(href(event.target.value, month))}
          >
            {spaces.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </div>
        <BlockActions spaceId={spaceId} day={day} today={today} />
      </div>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="!p-3 sm:!p-5">
          <div className="mb-4 flex items-center justify-between gap-1">
            <SpaceLink
              kind="text"
              href={href(spaceId, moveMonth(month, -1))}
              aria-label="Mês anterior"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </SpaceLink>
            <h2 className="text-center text-lg font-bold tracking-tight capitalize">
              {displayMonth(month)}
            </h2>
            <SpaceLink
              kind="text"
              href={href(spaceId, moveMonth(month, 1))}
              aria-label="Próximo mês"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </SpaceLink>
          </div>
          <CalendarGrid
            month={month}
            renderDay={(date) => {
              const items = dayEvents(date);
              const types = [...new Set(items.map(({ type }) => type))];
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={day === date}
                  onClick={() => setDay(date)}
                  aria-label={
                    longDay(date) +
                    ', ' +
                    items.length +
                    (items.length === 1 ? ' evento' : ' eventos')
                  }
                  aria-current={date === today ? 'date' : undefined}
                  className={
                    'ui-focus grid min-h-[2.65rem] min-w-0 place-content-start rounded-md border p-1 text-left text-xs font-semibold tabular-nums sm:min-h-16 sm:p-2 ' +
                    (date === day
                      ? 'border-ui-primary bg-ui-selected text-ui-primary'
                      : types.length
                        ? 'border-ui-border bg-ui-subtle hover:bg-ui-selected'
                        : 'border-ui-border bg-ui-surface hover:bg-ui-subtle')
                  }
                >
                  <span
                    className={
                      date === today
                        ? 'underline decoration-2 underline-offset-2'
                        : undefined
                    }
                  >
                    {Number(date.slice(-2))}
                  </span>
                  <span
                    className="mt-1 flex flex-wrap gap-0.5"
                    aria-hidden="true"
                  >
                    {types.map((type) => (
                      <span
                        key={type}
                        className={
                          'size-1.5 rounded-full ' + eventTypes[type].dot
                        }
                      />
                    ))}
                  </span>
                </button>
              );
            }}
          />
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Legenda">
            {Object.entries(eventTypes).map(([type, spec]) => (
              <Badge key={type} tone={spec.tone}>
                <span
                  className={'size-1.5 rounded-full ' + spec.dot}
                  aria-hidden="true"
                />
                {spec.label}
              </Badge>
            ))}
          </div>
        </Card>
        <section aria-labelledby="calendar-selected" className="grid gap-3">
          <h2
            id="calendar-selected"
            className="text-lg font-bold tracking-tight"
            aria-live="polite"
          >
            Ocupação em {displayDay(day)}
          </h2>
          {selected.length ? (
            <ul className="grid gap-3">
              {selected.map((event) => (
                <li key={event.id}>
                  <Card className="grid gap-2">
                    <Badge
                      tone={eventTypes[event.type].tone}
                      className="justify-self-start"
                      dot
                    >
                      {eventTypes[event.type].label}
                    </Badge>
                    <h3 className="font-bold wrap-anywhere">{event.label}</h3>
                    <p className="text-sm text-ui-muted">
                      {displayDay(event.start)}
                      {event.end !== event.start &&
                        ' a ' + displayDay(event.end)}
                    </p>
                    {event.type === 'manual' ? (
                      <BlockActions
                        block={event.id}
                        spaceId={spaceId}
                        day={day}
                        today={today}
                      />
                    ) : (
                      <SpaceLink
                        href={'/admin/reservas/' + event.id}
                        kind="text"
                        prefetch={false}
                        className="-ml-3 justify-self-start"
                      >
                        Ver reserva{' '}
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </SpaceLink>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Nenhum evento neste dia"
              description="Selecione outra data ou crie um bloqueio manual."
            />
          )}
        </section>
      </div>
    </>
  );
}
