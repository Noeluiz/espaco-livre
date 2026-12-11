import { releaseBlock } from '@/features/bookings/http';
export async function DELETE(
  request: Request,
  { params }: RouteContext<'/api/owner/blocks/[id]'>,
) {
  return releaseBlock(request, (await params).id);
}
