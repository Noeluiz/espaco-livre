import { respondWithOwnerResource } from '@/server/auth';
import { ownerStatus } from '@/features/bookings/http';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return respondWithOwnerResource(request, 'reservation', (await params).id);
}

export async function PATCH(
  request: Request,
  { params }: RouteContext<'/api/owner/reservations/[id]'>,
) {
  return ownerStatus(request, (await params).id);
}
