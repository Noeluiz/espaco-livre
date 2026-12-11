import { ownerCredentials } from '../../lib/owner-credentials';
import type { Database } from '../db/connection';
import type { OwnerAuth } from './engine';
import { loginRetryAfter } from './rate-limit';
import { demoAccountBlocked, type AuthSettings } from './settings';

export const privateHeaders = { 'Cache-Control': 'private, no-store' };

async function requestCredentials(request: Request) {
  if (
    request.headers.get('content-type')?.split(';')[0]?.trim() !==
      'application/json' ||
    !request.body
  )
    return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let raw = '';
  let bytes = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) {
        await reader.cancel();
        return null;
      }
      raw += decoder.decode(value, { stream: true });
    }

    const parsed = ownerCredentials.safeParse(
      JSON.parse(raw + decoder.decode()),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function handleOwnerAuth(
  request: Request,
  action: string,
  {
    auth,
    db,
    settings,
  }: { auth: OwnerAuth; db: Database; settings: AuthSettings },
) {
  if (action !== 'sign-in' && action !== 'sign-out')
    return new Response(null, { status: 404, headers: privateHeaders });
  if (request.method !== 'POST')
    return new Response(null, { status: 405, headers: privateHeaders });
  if (
    request.headers.get('origin') !== settings.origin ||
    new URL(request.url).search
  ) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }

  const signingIn = action === 'sign-in';
  const credentials = signingIn ? await requestCredentials(request) : null;
  if (signingIn && !credentials) {
    return Response.json(
      { code: 'invalid_input' },
      { status: 400, headers: privateHeaders },
    );
  }

  if (credentials) {
    const seconds = await loginRetryAfter(
      db,
      settings.secret,
      credentials.email,
    );
    if (seconds !== null) {
      return Response.json(
        { code: 'rate_limited' },
        {
          status: 429,
          headers: { ...privateHeaders, 'Retry-After': String(seconds) },
        },
      );
    }
    if (demoAccountBlocked(credentials.email))
      return Response.json(
        { code: 'invalid_credentials' },
        { status: 401, headers: privateHeaders },
      );
  }

  const forwarded = new Headers({
    origin: settings.origin,
    'content-type': 'application/json',
  });
  const cookie = request.headers.get('cookie');
  if (cookie) forwarded.set('cookie', cookie);
  const result = await auth.handler(
    new Request(
      settings.origin +
        '/api/auth/' +
        (signingIn ? 'sign-in/email' : 'sign-out'),
      {
        method: 'POST',
        headers: forwarded,
        body: JSON.stringify(credentials ?? {}),
      },
    ),
  );
  if (!result.ok) {
    return Response.json(
      {
        code:
          signingIn && result.status < 500
            ? 'invalid_credentials'
            : 'unavailable',
      },
      {
        status: signingIn && result.status < 500 ? 401 : 503,
        headers: privateHeaders,
      },
    );
  }

  const headers = new Headers(privateHeaders);
  for (const value of result.headers.getSetCookie())
    headers.append('Set-Cookie', value);
  return new Response(null, { status: 204, headers });
}
