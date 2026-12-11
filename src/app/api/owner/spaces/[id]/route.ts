import { respondWithOwnerResource } from '@/server/auth';
import { writeSpace } from '@/features/spaces/http';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return respondWithOwnerResource(request, 'space', (await params).id);
}

export async function PATCH(
  request: Request,
  { params }: RouteContext<'/api/owner/spaces/[id]'>,
) {
  return writeSpace(request, (await params).id);
}
