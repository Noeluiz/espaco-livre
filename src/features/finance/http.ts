import 'server-only';
import type { z } from 'zod';
import { ownerAuthContext } from '@/server/auth';
import { privateHeaders } from '@/server/auth/http';
import { readOwner } from '@/server/auth/owners';
import { ownerRequestRetryAfter } from '@/server/auth/rate-limit';
import { financeId, listInput, paymentInput, reversalInput } from './contracts';
import { FinanceIssue, recordPayment, reversePayment } from './ledger';
import { exportFinance, financeList } from './reports';

const headers = { ...privateHeaders, 'X-Content-Type-Options': 'nosniff' };

async function parse<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  if (
    request.headers.get('content-type')?.split(';')[0]?.trim() !==
      'application/json' ||
    !request.body
  )
    throw new FinanceIssue(400, 'Envie os dados pelo formulário.');
  if (Number(request.headers.get('content-length')) > 4096)
    throw new FinanceIssue(413, 'O formulário excede o limite de dados.');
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
        void reader.cancel().catch(() => undefined);
        throw new FinanceIssue(413, 'O formulário excede o limite de dados.');
      }
      raw += decoder.decode(value, { stream: true });
    }
    const input = schema.safeParse(JSON.parse(raw + decoder.decode()));
    if (!input.success)
      throw new FinanceIssue(
        400,
        input.error.issues[0]?.message ?? 'Revise os dados informados.',
      );
    return input.data;
  } catch (error) {
    if (error instanceof FinanceIssue) throw error;
    throw new FinanceIssue(400, 'Não foi possível ler o formulário.');
  } finally {
    reader.releaseLock();
  }
}

async function identity(request: Request) {
  const { db, auth, settings } = ownerAuthContext();
  const owner = await readOwner(db, auth, request.headers);
  if (!owner)
    throw new FinanceIssue(401, 'Sua sessão terminou. Entre novamente.');
  if (request.headers.get('origin') !== settings.origin)
    throw new FinanceIssue(403, 'A origem do formulário não é válida.');
  return { db, ownerId: owner.id };
}

function identifier(raw: string | null, status: number, message: string) {
  const id = financeId.safeParse(raw);
  if (!id.success) throw new FinanceIssue(status, message);
  return id.data;
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers });
async function respond(run: () => Promise<Response>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof FinanceIssue)
      return json({ message: error.message }, error.status);
    return json(
      {
        message:
          'O financeiro está temporariamente indisponível. Tente novamente.',
      },
      503,
    );
  }
}

export function ownerFinanceList(request: Request) {
  return respond(async () => {
    const { db, ownerId } = await identity(request);
    return json(
      await financeList(db, ownerId, await parse(request, listInput)),
    );
  });
}

export function ownerFinanceExport(request: Request) {
  return respond(async () => {
    const { db, ownerId } = await identity(request);
    const wait = await ownerRequestRetryAfter(db, 'export', ownerId);
    if (wait !== null)
      return Response.json(
        { message: 'Aguarde antes de exportar novamente.' },
        {
          status: 429,
          headers: { ...headers, 'Retry-After': String(wait) },
        },
      );
    const csv = await exportFinance(
      db,
      ownerId,
      await parse(request, listInput),
    );
    return new Response(csv, {
      headers: {
        ...headers,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition':
          'attachment; filename="espaco-livre-financeiro.csv"',
      },
    });
  });
}

export function ownerPayment(request: Request, rawId: string) {
  return respond(async () => {
    const { db, ownerId } = await identity(request);
    const reservation = identifier(rawId, 404, 'Reserva não encontrada.');
    const key = identifier(
      request.headers.get('idempotency-key'),
      400,
      'Identificador de envio inválido.',
    );
    const result = await recordPayment(
      db,
      ownerId,
      reservation,
      key,
      await parse(request, paymentInput),
    );
    return json(result, result.repeated ? 200 : 201);
  });
}

export function ownerReversal(
  request: Request,
  rawId: string,
  rawPayment: string,
) {
  return respond(async () => {
    const { db, ownerId } = await identity(request);
    const reservation = identifier(rawId, 404, 'Reserva não encontrada.');
    const payment = identifier(rawPayment, 404, 'Pagamento não encontrado.');
    const key = identifier(
      request.headers.get('idempotency-key'),
      400,
      'Identificador de envio inválido.',
    );
    const { reason } = await parse(request, reversalInput);
    return json(
      await reversePayment(db, ownerId, reservation, payment, key, reason),
    );
  });
}
