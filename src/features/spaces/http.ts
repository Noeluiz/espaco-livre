import 'server-only';

import { z } from 'zod';
import { ownerAuthContext } from '@/server/auth';
import { privateHeaders } from '@/server/auth/http';
import { readOwner } from '@/server/auth/owners';
import { ownerRequestRetryAfter } from '@/server/auth/rate-limit';
import { SpaceIssue } from './errors';
import { getSpaceImage, saveManagedSpace } from './management';
import { imageMaxBytes, imagesPerSpace, spaceId, spaceInput } from './schema';
import { imageStorage } from './storage';

const maximumBody = imagesPerSpace * imageMaxBytes + 128 * 1024;

async function multipart(request: Request) {
  const type = request.headers.get('content-type');
  if (!type?.toLowerCase().startsWith('multipart/form-data;') || !request.body)
    throw new SpaceIssue(400, 'Envie os dados e as imagens pelo formulário.');
  const invalidBody = () =>
    new SpaceIssue(413, 'As imagens e os dados excederam o tamanho permitido.');
  if (Number(request.headers.get('content-length')) > maximumBody)
    throw invalidBody();
  const reader = request.body.getReader();
  const parts: Buffer[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBody) {
        void reader.cancel().catch(() => undefined);
        throw invalidBody();
      }
      parts.push(Buffer.from(value));
    }
    return await new Response(new Uint8Array(Buffer.concat(parts, size)), {
      headers: { 'Content-Type': type },
    }).formData();
  } catch (error) {
    if (error instanceof SpaceIssue) throw error;
    throw new SpaceIssue(400, 'Não foi possível ler os dados enviados.');
  } finally {
    reader.releaseLock();
  }
}

const problem = (status: number, message: string) =>
  Response.json({ message }, { status, headers: privateHeaders });

export async function writeSpace(request: Request, id: string | null) {
  try {
    const { db, settings, auth } = ownerAuthContext();
    const owner = await readOwner(db, auth, request.headers);
    if (!owner) return problem(401, 'Sua sessão terminou. Entre novamente.');
    if (request.headers.get('origin') !== settings.origin)
      return problem(403, 'A origem do formulário não é válida.');
    if (id && !spaceId.safeParse(id).success)
      return problem(404, 'Espaço não encontrado.');
    const key = request.headers.get('idempotency-key');
    if (!id && !spaceId.safeParse(key).success)
      return problem(
        400,
        'Identificador do cadastro inválido. Reabra o formulário.',
      );

    const wait = await ownerRequestRetryAfter(db, 'spaceWrite', owner.id);
    if (wait !== null)
      return Response.json(
        { message: 'Aguarde antes de salvar novamente.' },
        {
          status: 429,
          headers: { ...privateHeaders, 'Retry-After': String(wait) },
        },
      );
    const body = await multipart(request);
    const [payload] = body.getAll('space');
    if (
      typeof payload !== 'string' ||
      payload.length > 32_000 ||
      body.getAll('space').length !== 1
    )
      return problem(400, 'Dados do espaço inválidos.');
    let draft: unknown;
    try {
      draft = JSON.parse(payload);
    } catch {
      return problem(400, 'Dados do espaço inválidos.');
    }
    const parsed = spaceInput.safeParse(draft);
    if (!parsed.success)
      return Response.json(
        {
          message: 'Revise os campos indicados.',
          fields: z.flattenError(parsed.error).fieldErrors,
        },
        { status: 400, headers: privateHeaders },
      );

    const expected = new Set(
      parsed.data.images
        .filter((image) => image.kind === 'upload')
        .map(({ id }) => id),
    );
    const files = new Map<string, File>();
    for (const [key, value] of body) {
      if (key === 'space') continue;
      const image = key.startsWith('image:') ? key.slice(6) : '';
      if (typeof value === 'string' || !expected.has(image) || files.has(image))
        return problem(
          400,
          'As imagens enviadas não correspondem à lista do formulário.',
        );
      files.set(image, value);
    }
    if (files.size !== expected.size)
      return problem(400, 'Uma das imagens selecionadas está ausente.');

    const saved = await saveManagedSpace(
      db,
      imageStorage(),
      owner,
      id,
      parsed.data,
      files,
      key ?? undefined,
    );
    return Response.json(
      { id: saved },
      { status: id ? 200 : 201, headers: privateHeaders },
    );
  } catch (error) {
    if (error instanceof SpaceIssue)
      return Response.json(
        { message: error.message, fields: error.fields },
        {
          status: error.status,
          headers: privateHeaders,
        },
      );
    return problem(
      503,
      'Não foi possível confirmar o salvamento. Confira a lista antes de tentar novamente.',
    );
  }
}

export async function readManagedImage(
  request: Request,
  space: string,
  image: string,
) {
  try {
    const { db, auth } = ownerAuthContext();
    const owner = await readOwner(db, auth, request.headers);
    if (!owner)
      return new Response(null, { status: 401, headers: privateHeaders });
    if (!spaceId.safeParse(space).success || !spaceId.safeParse(image).success)
      return new Response(null, { status: 404, headers: privateHeaders });
    const reference = await getSpaceImage(db, owner, space, image);
    const bytes = reference ? await imageStorage().read(reference) : null;
    if (!bytes)
      return new Response(null, { status: 404, headers: privateHeaders });
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...privateHeaders,
        'Content-Type': 'image/webp',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
