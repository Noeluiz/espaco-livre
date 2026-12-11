import { respondWithOwnerResource } from '@/server/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return respondWithOwnerResource(request, 'reservation', (await params).id);
}
