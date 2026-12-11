import { Spinner } from '@/components/ui/loading';
import { AdminFrame } from '../../admin-frame';

export default function BookingDetailLoading() {
  return (
    <AdminFrame section="bookings">
      <p role="status" className="flex items-center gap-2">
        <Spinner /> Carregando detalhes da reserva…
      </p>
    </AdminFrame>
  );
}
