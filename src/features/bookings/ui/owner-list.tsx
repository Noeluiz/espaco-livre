'use client';

import { ArrowUpRight, ListFilter, Search } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Alert, EmptyState } from '@/components/ui/feedback';
import { DateInput } from '@/components/ui/date-input';
import { Input, Label, Select } from '@/components/ui/form';
import { Card } from '@/components/ui/layout';
import { Pagination } from '@/components/ui/pagination';
import { formatSpacePrice } from '@/features/spaces/schema';
import { displayDay } from '../dates';
import { reservationReference } from '../reference';
import type { BookingList, ownerFilters } from '../owner';
import { bookingStatuses, statusLabels, type BookingStatus } from '../schema';
import { BookingBadge } from './status';

type Filters = z.input<typeof ownerFilters>;

export function OwnerBookingList({
  initial,
  spaces,
}: {
  initial: BookingList;
  spaces: { id: string; name: string }[];
}) {
  const [result, setResult] = useState(initial);
  const [applied, setApplied] = useState<Filters>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function search(filters: Filters) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/owner/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filters),
      });
      if (!response.ok) {
        const failure = (await response.json()) as { message?: string };
        setError(failure.message || 'A consulta está indisponível.');
        return;
      }
      setResult((await response.json()) as BookingList);
      setApplied(filters);
    } catch {
      setError('Não foi possível buscar as reservas. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fields = (name: string) => String(form.get(name) || '') || undefined;
    void search({
      q: fields('q'),
      space: fields('space'),
      status: fields('status') as BookingStatus | undefined,
      start: fields('start'),
      end: fields('end'),
      order: fields('order') as Filters['order'],
      page: 1,
    });
  }

  return (
    <div className="mt-6 grid gap-5">
      <Card as="div">
        <form aria-label="Filtros de reservas" method="post" onSubmit={submit}>
          <fieldset disabled={busy} className="grid min-w-0 gap-3">
            <div className="grid min-w-0 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="search-reservas">Referência ou cliente</Label>
                <Input
                  id="search-reservas"
                  name="q"
                  type="search"
                  maxLength={100}
                  placeholder="Nome ou referência"
                />
              </div>
              <Button type="submit" leadingIcon={<Search />} loading={busy}>
                Buscar reservas
              </Button>
            </div>
            <details className="border-t border-ui-border pt-2">
              <summary className="ui-focus min-h-ui-target cursor-pointer rounded-sm py-2.5 text-sm font-semibold text-ui-primary">
                <ListFilter className="mr-1 inline size-4" aria-hidden="true" />{' '}
                Filtros adicionais
              </summary>
              <div className="grid min-w-0 gap-3 pt-2 sm:grid-cols-2 xl:grid-cols-3">
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="search-space">Espaço</Label>
                  <Select id="search-space" name="space">
                    <option value="">Todos os espaços</option>
                    {spaces.map(({ id, name }) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="search-status">Status</Label>
                  <Select id="search-status" name="status">
                    <option value="">Todos os status</option>
                    {bookingStatuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="search-start">Período a partir de</Label>
                  <DateInput id="search-start" name="start" />
                </div>
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="search-end">Período até</Label>
                  <DateInput id="search-end" name="end" />
                </div>
                <div className="grid min-w-0 gap-1">
                  <Label htmlFor="search-order">Ordenar por</Label>
                  <Select id="search-order" name="order">
                    <option value="recent">Mais recentes</option>
                    <option value="old">Mais antigas</option>
                    <option value="start">Início do evento</option>
                  </Select>
                </div>
                <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-3">
                  <Button
                    type="reset"
                    variant="ghost"
                    onClick={() => {
                      if (!busy) void search({});
                    }}
                  >
                    Limpar filtros
                  </Button>
                </div>
              </div>
            </details>
          </fieldset>
        </form>
      </Card>
      {error && <Alert title={error} tone="danger" announce />}
      <p className="text-sm font-semibold" role="status">
        {busy
          ? 'Carregando reservas…'
          : result.total === 1
            ? '1 reserva encontrada'
            : result.total + ' reservas encontradas'}
      </p>
      {result.entries.length ? (
        <ul className="grid gap-3" aria-busy={busy}>
          {result.entries.map((item) => (
            <li key={item.id}>
              <Card className="grid gap-3 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ui-primary">
                    {item.space}
                  </p>
                  <Link
                    prefetch={false}
                    href={'/admin/reservas/' + item.id}
                    className="ui-focus inline-flex items-center gap-1 text-base font-bold wrap-anywhere hover:underline"
                  >
                    {item.customerName}
                    <ArrowUpRight
                      className="size-4 shrink-0 text-ui-primary"
                      aria-hidden="true"
                    />
                  </Link>
                  <p className="mt-0.5 text-xs wrap-anywhere text-ui-muted">
                    {reservationReference(item.id)}
                  </p>
                </div>
                <div className="grid gap-0.5 text-sm text-ui-muted">
                  <p>
                    {displayDay(item.start)}
                    {item.end !== item.start && ' a ' + displayDay(item.end)}
                  </p>
                  <p>
                    {item.guests ? item.guests + ' convidados · ' : ''}
                    {formatSpacePrice(item.priceCents)}
                  </p>
                </div>
                <div className="justify-self-start">
                  <BookingBadge status={item.status} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Nenhuma reserva encontrada"
          description="Ajuste os filtros ou consulte novamente após receber solicitações."
        />
      )}
      {result.totalPages > 1 && (
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          label="Paginação de reservas"
          onPageChange={(page) => {
            if (!busy) void search({ ...applied, page });
          }}
        />
      )}
    </div>
  );
}
