'use client';
import { ArrowUpRight, Download, ListFilter, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, Badge, EmptyState } from '@/components/ui/feedback';
import { DateInput } from '@/components/ui/date-input';
import { Input, Label, Select } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { formatSpacePrice } from '@/features/spaces/schema';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { displayDay, localToday } from '@/features/bookings/dates';
import { reservationReference } from '@/features/bookings/reference';
import {
  financialStatuses,
  formatInstant,
  listInput,
  methods,
  reportZone,
  type ListFilters,
  type FinancialStatus,
} from '../contracts';
import type { FinanceList } from '../reports';
import { SpaceOptions, type FinanceSpace } from './dashboard-filters';

export function FinanceBadge({ situation }: { situation: FinancialStatus }) {
  return (
    <Badge
      dot
      tone={
        situation === 'paid'
          ? 'success'
          : situation === 'partial'
            ? 'warning'
            : 'neutral'
      }
    >
      {financialStatuses[situation]}
    </Badge>
  );
}

export function FinanceListView({
  initial,
  spaces,
}: {
  initial: FinanceList;
  spaces: FinanceSpace[];
}) {
  const [result, setResult] = useState(initial);
  const [applied, setApplied] = useState<ListFilters>({
    view: 'balances',
    q: '',
    page: 1,
  });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');

  async function load(filters: ListFilters, download = false) {
    setBusy(true);
    setFailure('');
    setNotice('');
    try {
      const response = await fetch(
        '/api/owner/finance' + (download ? '/export' : ''),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(filters),
        },
      );
      if (!response.ok) {
        const error = (await response.json()) as { message?: string };
        setFailure(error.message ?? 'Não foi possível consultar os dados.');
        return;
      }
      if (download) {
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = 'espaco-livre-financeiro.csv';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setNotice('CSV exportado.');
      } else {
        setResult((await response.json()) as FinanceList);
        setApplied(filters);
      }
    } catch {
      setFailure('A resposta não chegou. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) || '') || undefined;
    const parsed = listInput.safeParse({
      view: applied.view,
      q: value('q'),
      space: value('space'),
      start: value('start'),
      end: value('end'),
      situation: value('situation'),
      page: 1,
    });
    if (!parsed.success) {
      setFailure(parsed.error.issues[0]?.message ?? 'Revise os filtros.');
      return;
    }
    void load(parsed.data);
  }

  const movements = applied.view === 'movements';
  return (
    <div className="mt-5 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="grid w-full grid-cols-2 gap-1 rounded-ui-control border border-ui-border bg-ui-surface p-1 sm:flex sm:w-auto"
          role="group"
          aria-label="Visão financeira"
        >
          {(['balances', 'movements'] as const).map((view) => (
            <Button
              key={view}
              size="sm"
              variant={applied.view === view ? 'primary' : 'ghost'}
              aria-pressed={applied.view === view}
              className="min-w-0 px-1.5 sm:px-3"
              disabled={busy}
              onClick={() => {
                if (applied.view !== view)
                  void load({ ...applied, view, page: 1 });
              }}
            >
              {view === 'balances' ? 'Saldos por reserva' : 'Movimentações'}
            </Button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          leadingIcon={<Download />}
          disabled={busy || result.total === 0}
          onClick={() => void load(applied, true)}
        >
          Exportar CSV
        </Button>
      </div>
      <form
        method="post"
        onSubmit={submit}
        aria-label="Filtros financeiros"
        className="grid min-w-0 gap-3 rounded-ui-panel border border-ui-border bg-ui-surface p-3 shadow-ui-panel sm:p-4"
      >
        <fieldset disabled={busy} className="grid min-w-0 gap-3">
          <div className="grid min-w-0 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="grid min-w-0 gap-1">
              <Label htmlFor="finance-search">
                Cliente ou referência da reserva
              </Label>
              <Input
                id="finance-search"
                name="q"
                type="search"
                maxLength={100}
                placeholder="Nome ou referência"
              />
            </div>
            <Button type="submit" leadingIcon={<Search />} loading={busy}>
              Buscar
            </Button>
          </div>
          <details className="border-t border-ui-border pt-2">
            <summary className="ui-focus cursor-pointer rounded-sm py-2 text-sm font-semibold text-ui-primary">
              <ListFilter aria-hidden="true" className="mr-1 inline size-4" />
              Filtros adicionais
            </summary>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-space">Espaço</Label>
                <Select id="finance-space" name="space">
                  <SpaceOptions spaces={spaces} />
                </Select>
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-situation">Situação financeira</Label>
                <Select id="finance-situation" name="situation">
                  <option value="">Todas</option>
                  {Object.entries(financialStatuses).map(([id, text]) => (
                    <option key={id} value={id}>
                      {text}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-start">De</Label>
                <DateInput id="finance-start" name="start" />
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor="finance-end">Até</Label>
                <DateInput id="finance-end" name="end" />
              </div>
              <div className="flex flex-wrap gap-1 sm:col-span-2 xl:col-span-4">
                <Button type="submit" size="sm">
                  Aplicar filtros
                </Button>
                <Button
                  type="reset"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void load({ view: applied.view, q: '', page: 1 })
                  }
                >
                  Limpar filtros
                </Button>
              </div>
            </div>
          </details>
        </fieldset>
      </form>
      {failure && <Alert title={failure} announce tone="danger" />}
      {notice && <Alert title={notice} announce tone="success" />}
      <p className="text-sm font-semibold" role="status">
        {busy
          ? 'Consultando financeiro…'
          : movements
            ? result.total +
              ' ' +
              (result.total === 1 ? 'movimentação' : 'movimentações')
            : result.total +
              ' ' +
              (result.total === 1 ? 'reserva' : 'reservas')}
      </p>
      {result.rows.length > 0 ? (
        <ul
          aria-busy={busy}
          className="grid gap-2 lg:gap-0 lg:rounded-ui-panel lg:border lg:border-ui-border lg:bg-ui-surface"
        >
          {result.rows.map((row) => (
            <li
              key={row.movementId ? row.movementId + row.kind : row.id}
              className="grid min-w-0 gap-2.5 rounded-ui-panel border border-ui-border bg-ui-surface p-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.1fr)_auto] lg:items-center lg:rounded-none lg:border-x-0 lg:border-t-0 lg:px-4 lg:py-2.5 lg:last:border-b-0"
            >
              <div className="min-w-0">
                <p className="font-bold wrap-anywhere">{row.customer}</p>
                <p className="mt-0.5 text-sm wrap-anywhere text-ui-muted">
                  {row.space} ·{' '}
                  {movements
                    ? formatInstant(row.date)
                    : displayDay(localToday(reportZone, new Date(row.date)))}
                </p>
                <p className="mt-0.5 font-mono text-[0.7rem] wrap-anywhere text-ui-muted">
                  {reservationReference(row.id)}
                </p>
              </div>
              {movements ? (
                <div className="min-w-0">
                  <p
                    className={
                      'text-sm font-bold tabular-nums ' +
                      (row.kind === 'receipt'
                        ? 'text-ui-success'
                        : 'text-ui-danger')
                    }
                  >
                    {formatSpacePrice(row.cents ?? 0)} ·{' '}
                    {row.kind === 'receipt' ? 'Recebimento' : 'Estorno'}
                  </p>
                  <p className="text-xs wrap-anywhere text-ui-muted">
                    {row.method && methods[row.method]}
                    {row.reference && ' · ' + row.reference}
                  </p>
                </div>
              ) : (
                <dl className="grid min-w-0 grid-cols-3 gap-2 rounded-ui-control bg-ui-canvas p-2 text-xs leading-tight tabular-nums sm:text-sm lg:bg-transparent lg:p-0 lg:text-right">
                  <div className="min-w-0">
                    <dt className="text-ui-muted">Acordado</dt>
                    <dd className="mt-0.5 font-semibold wrap-anywhere">
                      {formatSpacePrice(row.agreed)}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-ui-muted">Recebido</dt>
                    <dd className="mt-0.5 font-semibold wrap-anywhere text-ui-success">
                      {formatSpacePrice(row.received)}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-ui-muted">Saldo</dt>
                    <dd
                      className={
                        'mt-0.5 font-bold wrap-anywhere ' +
                        (row.balance > 0 ? 'text-ui-warning' : 'text-ui-muted')
                      }
                    >
                      {formatSpacePrice(row.balance)}
                    </dd>
                  </div>
                </dl>
              )}
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <FinanceBadge situation={row.situation} />
                <SpaceLink
                  href={'/admin/financeiro/' + row.id}
                  prefetch={false}
                  kind="text"
                  aria-label={'Ver financeiro de ' + row.customer}
                >
                  Ver detalhes{' '}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </SpaceLink>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={
            movements
              ? 'Nenhuma movimentação encontrada'
              : 'Nenhuma reserva encontrada'
          }
          description="Ajuste os filtros para consultar outros resultados."
        />
      )}
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        label="Paginação financeira"
        onPageChange={(page) => {
          if (!busy) void load({ ...applied, page });
        }}
      />
    </div>
  );
}
