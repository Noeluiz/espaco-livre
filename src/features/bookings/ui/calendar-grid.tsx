import type { ReactNode } from 'react';
import { monthDays } from '../dates';

const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export function CalendarGrid({
  month,
  renderDay,
}: {
  month: string;
  renderDay: (day: string) => ReactNode;
}) {
  const { offset, days } = monthDays(month);
  return (
    <div className="grid grid-cols-7 gap-0.5 text-center sm:gap-1">
      {weekdays.map((day) => (
        <span
          key={day}
          className="pb-1 text-[0.68rem] font-semibold text-ui-muted"
        >
          {day}
        </span>
      ))}
      {Array.from({ length: offset }, (_, index) => (
        <span key={'empty-' + index} aria-hidden="true" />
      ))}
      {days.map(renderDay)}
    </div>
  );
}
