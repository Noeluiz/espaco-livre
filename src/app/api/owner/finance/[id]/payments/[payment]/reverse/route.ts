import { ownerReversal } from '@/features/finance/http';
export async function POST(
  request: Request,
  {
    params,
  }: RouteContext<'/api/owner/finance/[id]/payments/[payment]/reverse'>,
) {
  const { id, payment } = await params;
  return ownerReversal(request, id, payment);
}
