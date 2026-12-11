import { readManagedImage } from '@/features/spaces/http';

export async function GET(
  request: Request,
  { params }: RouteContext<'/api/owner/spaces/[id]/images/[image]'>,
) {
  const { id, image } = await params;
  return readManagedImage(request, id, image);
}
