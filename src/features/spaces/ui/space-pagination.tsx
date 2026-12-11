'use client';

import { useRouter } from 'next/navigation';
import { Pagination } from '@/components/ui/pagination';
import { spaceListUrl, type SpaceFilters } from '../schema';

export function SpacePagination({
  filters,
  totalPages,
}: {
  filters: SpaceFilters;
  totalPages: number;
}) {
  const router = useRouter();
  return (
    <Pagination
      page={filters.page}
      totalPages={totalPages}
      label="Paginação de espaços"
      onPageChange={(page) => router.push(spaceListUrl({ ...filters, page }))}
    />
  );
}
