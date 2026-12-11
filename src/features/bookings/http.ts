import 'server-only';
import { z } from 'zod';
import { ownerAuthContext } from '@/server/auth';
import { privateHeaders } from '@/server/auth/http';
import { readOwner } from '@/server/auth/owners';
import { authSettings } from '@/server/auth/settings';
import { getDatabase } from '@/server/db';
import { publicSlug } from '@/features/catalog/filters';
import { BookingIssue, readAvailability } from './availability';
import {
  changeBookingStatus,
  createManualBlock,
  listBookings,
  ownerFilters,
  releaseManualBlock,
} from './owner';
import { blockInput, bookingId, bookingInput, statusInput } from './schema';
import { submitBooking } from './submit';

const headers = { ...privateHeaders, 'X-Content-Type-Options': 'nosniff' };

async function body(request: Request) {
  const invalid = new BookingIssue(400, 'Dados do formulário inválidos.');
  if (
    request.headers.get('content-type')?.split(';')[0]?.trim() !==
      'application/json' ||
    !request.body
  )
    throw invalid;
  const tooLarge = new BookingIssue(
    413,
    'Os dados do formulário excederam o limite.',
  );
  if (Number(request.headers.get('content-length')) > 8192) throw tooLarge;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let raw = '';
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(raw + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > 8192) {
        void reader.cancel().catch(() => undefined);
        throw tooLarge;
      }
      raw += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    if (error instanceof BookingIssue) throw error;
    throw invalid;
  } finally {
    reader.releaseLock();
  }
}

async function parse<T extends z.ZodType>(
  schema: T,
  request: Request,
): Promise<z.output<T>> {
  const item = schema.safeParse(await body(request));
  if (!item.success)
    throw new BookingIssue(
      400,
      'Revise os dados informados.',
      z.flattenError(item.error).fieldErrors,
    );
  return item.data;
}

function sameOrigin(request: Request, origin: string) {
  if (request.headers.get('origin') !== origin)
    throw new BookingIssue(403, 'A origem do formulário não é válida.');
}

function key(request: Request) {
  const id = bookingId.safeParse(request.headers.get('idempotency-key'));
  if (!id.success)
    throw new BookingIssue(400, 'Identificador de envio inválido.');
  return id.data;
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers });

async function respond(action: () => Promise<Response>) {
  try {
    return await action();
  } catch (error) {
    if (error instanceof BookingIssue)
      return Response.json(
        { message: error.message, fields: error.fields },
        {
          status: error.status,
          headers: error.retryAfter
            ? { ...headers, 'Retry-After': String(error.retryAfter) }
            : headers,
        },
      );
    return json(
      {
        message:
          'O serviço está temporariamente indisponível. Tente novamente.',
      },
      503,
    );
  }
}

export function publicAvailability(slug: string) {
  return respond(async () => {
    if (!publicSlug.safeParse(slug).success)
      throw new BookingIssue(404, 'Espaço indisponível.');
    return json(await readAvailability(getDatabase(), slug));
  });
}

export function publicBooking(request: Request, slug: string) {
  return respond(async () => {
    const settings = authSettings();
    sameOrigin(request, settings.origin);
    if (!publicSlug.safeParse(slug).success)
      throw new BookingIssue(404, 'Espaço indisponível.');
    const submissionKey = key(request);
    const input = await parse(bookingInput, request);
    const result = await submitBooking(
      getDatabase(),
      slug,
      submissionKey,
      input,
      settings.secret,
    );
    return json(result.receipt, result.repeated ? 200 : 201);
  });
}

async function authorized(request: Request) {
  const { db, auth, settings } = ownerAuthContext();
  const owner = await readOwner(db, auth, request.headers);
  if (!owner)
    throw new BookingIssue(401, 'Sua sessão terminou. Entre novamente.');
  sameOrigin(request, settings.origin);
  return { db, ownerId: owner.id };
}

export function ownerSearch(request: Request) {
  return respond(async () => {
    const { db, ownerId } = await authorized(request);
    return json(
      await listBookings(db, ownerId, await parse(ownerFilters, request)),
    );
  });
}

export function ownerStatus(request: Request, id: string) {
  return respond(async () => {
    const { db, ownerId } = await authorized(request);
    if (!bookingId.safeParse(id).success)
      throw new BookingIssue(404, 'Reserva não encontrada.');
    const { status } = await parse(statusInput, request);
    return json(await changeBookingStatus(db, ownerId, id, status));
  });
}

export function addBlock(request: Request) {
  return respond(async () => {
    const { db, ownerId } = await authorized(request);
    const id = key(request);
    return json(
      await createManualBlock(
        db,
        ownerId,
        id,
        await parse(blockInput, request),
      ),
      201,
    );
  });
}

export function releaseBlock(request: Request, id: string) {
  return respond(async () => {
    const { db, ownerId } = await authorized(request);
    if (!bookingId.safeParse(id).success)
      throw new BookingIssue(404, 'Bloqueio não encontrado.');
    return json(await releaseManualBlock(db, ownerId, id));
  });
}
