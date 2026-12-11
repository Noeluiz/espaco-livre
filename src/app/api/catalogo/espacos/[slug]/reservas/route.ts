import { publicBooking } from '@/features/bookings/http';
export async function POST(
  request: Request,
  { params }: RouteContext<'/api/catalogo/espacos/[slug]/reservas'>,
) {
  return publicBooking(request, (await params).slug);
}
