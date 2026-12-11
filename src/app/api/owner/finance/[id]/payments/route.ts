import { ownerPayment } from '@/features/finance/http';
export async function POST(
  request: Request,
  { params }: RouteContext<'/api/owner/finance/[id]/payments'>,
) {
  return ownerPayment(request, (await params).id);
}
