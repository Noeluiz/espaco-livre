import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, IconButton } from './button';

type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label?: string;
};

export function Pagination({
  page,
  totalPages,
  onPageChange,
  label = 'Paginação',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const current = Math.min(Math.max(page, 1), totalPages);
  const hasPrevious = current > 1;
  const hasNext = current < totalPages;
  const first = Math.max(1, Math.min(current - 1, totalPages - 2));
  const last = Math.min(totalPages, first + 2);
  const pages = Array.from(
    { length: last - first + 1 },
    (_, index) => first + index,
  );

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <IconButton
        label="Página anterior"
        icon={<ChevronLeft />}
        size="sm"
        variant="outline"
        aria-disabled={!hasPrevious || undefined}
        onClick={hasPrevious ? () => onPageChange(current - 1) : undefined}
      />
      {pages.map((number) => (
        <Button
          key={number}
          size="sm"
          variant={number === current ? 'primary' : 'ghost'}
          className="min-w-ui-target"
          aria-label={'Página ' + number}
          aria-current={number === current ? 'page' : undefined}
          onClick={() => {
            if (number !== current) onPageChange(number);
          }}
        >
          {number}
        </Button>
      ))}
      <IconButton
        label="Próxima página"
        icon={<ChevronRight />}
        size="sm"
        variant="outline"
        aria-disabled={!hasNext || undefined}
        onClick={hasNext ? () => onPageChange(current + 1) : undefined}
      />
      <span className="sr-only" role="status">
        Página {current} de {totalPages}
      </span>
    </nav>
  );
}
