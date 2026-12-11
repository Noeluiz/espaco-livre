import { publicAvailability } from '@/features/bookings/http';
export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/catalogo/espacos/[slug]/disponibilidade'>,
) {
  return publicAvailability((await params).slug);
}
