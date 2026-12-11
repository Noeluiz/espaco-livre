import { Card } from '@/components/ui/layout';
import { formatSpacePrice } from '@/features/spaces/schema';
import { bookingStatuses, statusLabels } from '@/features/bookings/schema';
import { formatCivilDay } from '@/lib/civil-date';
import { reportZone } from '../contracts';
import type { Dashboard } from '../dashboard';

const label = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
});
const compact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const pointLabel = (day: string) =>
  label.format(new Date(day + 'T00:00:00Z')).replace('.', '');

export function FinancialChart({ series }: { series: Dashboard['series'] }) {
  const numbers = series.flatMap(({ received, expected }) => [
    received,
    expected,
  ]);
  const max = Math.max(0, ...numbers);
  const min = Math.min(0, ...numbers);
  const scale = max - min || 1;
  const zero = max ? (max / scale) * 100 : 0;
  const tickEvery = Math.max(1, Math.ceil(series.length / 5));
  const ticks = [0, 25, 50, 75, 100];
  return (
    <Card>
      <h2 className="text-lg font-bold tracking-tight">Evolução financeira</h2>
      <ul
        aria-label="Legenda financeira"
        className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ui-muted"
      >
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm bg-ui-primary"
          />
          Recebido líquido
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm border border-ui-control bg-[#b1c9b7]"
          />
          Receita prevista
        </li>
      </ul>
      {max || min ? (
        <div
          className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-2 sm:gap-3"
          aria-hidden="true"
        >
          <div className="relative h-36 text-right text-[0.7rem] tabular-nums text-ui-muted sm:h-44">
            <span className="invisible">
              {compact.format((Math.abs(min) > max ? min : max) / 100)}
            </span>
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
                style={{ top: tick + '%' }}
              >
                {compact.format((max - (scale * tick) / 100) / 100)}
              </span>
            ))}
          </div>
          <div className="relative min-w-0">
            <div className="relative flex h-36 gap-[2px] border-y border-ui-border bg-[repeating-linear-gradient(to_bottom,transparent_0_24.5%,var(--ds-border)_24.5%_25%)] sm:h-44 sm:gap-2">
              <span
                className="absolute inset-x-0 border-t border-ui-control/60"
                style={{ top: zero + '%' }}
              />
              {series.map((item) => (
                <div
                  key={item.day}
                  className="relative flex min-w-0 flex-1 justify-center gap-px sm:gap-1"
                  title={
                    pointLabel(item.day) +
                    ' · ' +
                    formatSpacePrice(item.received) +
                    ' recebido · ' +
                    formatSpacePrice(item.expected) +
                    ' previsto'
                  }
                >
                  {[item.received, item.expected].map((amount, index) => {
                    const height = (Math.abs(amount) / scale) * 100;
                    return (
                      <span
                        key={index}
                        className="relative h-full w-full max-w-8"
                      >
                        <span
                          className={
                            'absolute inset-x-0 rounded-sm ' +
                            (index ? 'bg-[#b1c9b7]' : 'bg-ui-primary')
                          }
                          style={{
                            height: height + '%',
                            top: (amount >= 0 ? zero - height : zero) + '%',
                          }}
                        />
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-2 flex h-4 gap-[2px] text-[0.65rem] text-ui-muted sm:gap-2">
              {series.map(({ day }, index) => {
                const edge =
                  index === 0
                    ? 'left-0'
                    : index === series.length - 1
                      ? 'right-0'
                      : '';
                return (
                  <span className="relative min-w-0 flex-1" key={day}>
                    {(edge || index % tickEvery === 0) && (
                      <span
                        className={
                          'absolute whitespace-nowrap ' +
                          (edge || 'left-1/2 hidden -translate-x-1/2 md:block')
                        }
                      >
                        {pointLabel(day)}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-5 rounded-ui-control bg-ui-subtle p-4 text-sm text-ui-muted">
          Nenhum valor recebido ou previsto neste período.
        </p>
      )}
      <details className="mt-4 border-t border-ui-border pt-2">
        <summary className="ui-focus min-h-ui-target cursor-pointer rounded-sm py-2.5 text-sm font-semibold text-ui-primary">
          Ver dados do gráfico
        </summary>
        <table
          className="w-full table-fixed text-left text-xs sm:text-sm"
          aria-label={'Evolução financeira em ' + reportZone}
        >
          <thead>
            <tr className="text-ui-muted">
              <th className="py-2">Início</th>
              <th className="py-2 text-right">Recebido</th>
              <th className="py-2 text-right">Previsto</th>
            </tr>
          </thead>
          <tbody>
            {series.map((item) => (
              <tr key={item.day} className="border-t border-ui-border">
                <td className="py-1.5 tabular-nums">
                  {formatCivilDay(item.day)}
                </td>
                <td className="py-1.5 text-right wrap-anywhere">
                  {formatSpacePrice(item.received)}
                </td>
                <td className="py-1.5 text-right wrap-anywhere">
                  {formatSpacePrice(item.expected)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  );
}

const colors = {
  confirmed: 'bg-ui-primary',
  pending: 'bg-[#a36a18]',
  completed: 'bg-[#52866d]',
  rejected: 'bg-ui-danger',
  cancelled: 'bg-[#728179]',
};
export function StatusChart({
  statuses,
}: {
  statuses: Dashboard['current']['statuses'];
}) {
  const total = Object.values(statuses).reduce((sum, n) => sum + n, 0);
  return (
    <Card>
      <h2 className="text-lg font-bold tracking-tight">Reservas por status</h2>
      <p className="mt-1 text-sm text-ui-muted">
        {total} {total === 1 ? 'reserva no período' : 'reservas no período'}
      </p>
      {total > 0 && (
        <div
          aria-hidden="true"
          className="mt-5 flex h-3 gap-px overflow-hidden rounded-full bg-ui-subtle"
        >
          {bookingStatuses.map(
            (state) =>
              statuses[state] > 0 && (
                <span
                  key={state}
                  className={colors[state]}
                  style={{ flex: statuses[state] }}
                />
              ),
          )}
        </div>
      )}
      <ul className="mt-4 grid gap-2 text-sm">
        {bookingStatuses.map((state) => (
          <li key={state} className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className={'size-2.5 shrink-0 rounded-full ' + colors[state]}
              />
              {statusLabels[state]}
            </span>
            <strong className="tabular-nums">{statuses[state]}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}
