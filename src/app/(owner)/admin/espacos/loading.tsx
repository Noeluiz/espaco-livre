import { Skeleton, Spinner } from '@/components/ui/loading';
import { AdminFrame } from '../admin-frame';

export default function SpacesLoading() {
  return (
    <AdminFrame section="spaces">
      <div className="flex items-center gap-3 text-ui-primary">
        <Spinner label="Carregando espaços" />
        <p aria-hidden="true">Carregando espaços…</p>
      </div>
      <Skeleton className="mt-6 h-20" />
      <Skeleton className="mt-4 h-40" />
    </AdminFrame>
  );
}
