import { ownerAuthContext } from '@/server/auth';
import { handleOwnerAuth, privateHeaders } from '@/server/auth/http';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  if (action !== 'sign-in' && action !== 'sign-out')
    return new Response(null, { status: 404, headers: privateHeaders });

  try {
    return await handleOwnerAuth(request, action, ownerAuthContext());
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
