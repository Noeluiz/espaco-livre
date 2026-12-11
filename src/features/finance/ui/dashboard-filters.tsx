'use client';
import { useEffect, useState } from 'react';
import { ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Label, Select } from '@/components/ui/form';
import { periods, type PeriodChoice } from '../contracts';

export type FinanceSpace = { id: string; name: string };

export function SpaceOptions({ spaces }: { spaces: FinanceSpace[] }) {
  return (
    <>
      <option value="">Todos os espaços</option>
      {spaces.map(({ id, name }) => (
        <option key={id} value={id} label={name} />
      ))}
    </>
  );
}

export function DashboardFilters({
  spaces,
  selected,
  choice,
  start,
  end,
}: {
  spaces: FinanceSpace[];
  selected: string;
  choice: PeriodChoice;
  start: string;
  end: string;
}) {
  const [period, setPeriod] = useState(choice);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <form
      action="/admin"
      aria-label="Filtros do painel"
      className="rounded-ui-panel border border-ui-border bg-ui-surface p-3 shadow-ui-panel sm:p-4"
    >
      <fieldset
        disabled={!ready}
        className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_auto] sm:items-end"
      >
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="dashboard-space">Espaço</Label>
          <Select id="dashboard-space" name="space" defaultValue={selected}>
            <SpaceOptions spaces={spaces} />
          </Select>
        </div>
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="dashboard-period">Período</Label>
          <Select
            id="dashboard-period"
            name="period"
            value={period}
            onChange={(event) => setPeriod(event.target.value as PeriodChoice)}
          >
            {Object.entries(periods).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <Button
          type="submit"
          leadingIcon={<ListFilter />}
          className="sm:col-start-3 sm:row-start-1"
        >
          Aplicar filtros
        </Button>
        {period === 'custom' && (
          <div className="grid min-w-0 gap-3 sm:col-span-3 sm:grid-cols-2">
            <div className="grid min-w-0 gap-1">
              <Label htmlFor="dashboard-start">Data inicial</Label>
              <DateInput
                id="dashboard-start"
                name="start"
                defaultValue={start}
                required
              />
            </div>
            <div className="grid min-w-0 gap-1">
              <Label htmlFor="dashboard-end">Data final</Label>
              <DateInput
                id="dashboard-end"
                name="end"
                defaultValue={end}
                required
              />
            </div>
          </div>
        )}
      </fieldset>
    </form>
  );
}
