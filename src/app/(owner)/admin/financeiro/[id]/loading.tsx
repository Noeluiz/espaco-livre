import { Spinner } from '@/components/ui/loading';
import { AdminFrame } from '../../admin-frame';
export default function Loading() {
  return (
    <AdminFrame section="finance">
      <p role="status" className="flex items-center gap-2">
        <Spinner /> Carregando pagamentos…
      </p>
    </AdminFrame>
  );
}
