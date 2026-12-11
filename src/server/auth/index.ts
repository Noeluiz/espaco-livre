import 'server-only';

import { headers } from 'next/headers';
import { z } from 'zod';
import { getDatabase } from '../db';
import { createOwnerAuth } from './engine';
import { privateHeaders } from './http';
import { findOwnerReservation, findOwnerSpace, readOwner } from './owners';
import { authSettings } from './settings';

function createContext() {
  const settings = authSettings();
  const db = getDatabase();
  return { db, settings, auth: createOwnerAuth(db, settings) };
}

let context: ReturnType<typeof createContext> | undefined;

export function ownerAuthContext() {
  return (context ??= createContext());
}

export async function getOwner() {
  const requestHeaders = await headers();
  try {
    const { db, auth } = ownerAuthContext();
    return await readOwner(db, auth, requestHeaders);
  } catch {
    // O erro original do driver pode carregar parâmetros da consulta de sessão.
    throw new Error('Não foi possível validar a sessão.');
  }
}

const resourceId = z.uuid();

export async function respondWithOwnerResource(
  request: Request,
  kind: 'space' | 'reservation',
  id: string,
) {
  try {
    const { db, auth } = ownerAuthContext();
    const owner = await readOwner(db, auth, request.headers);
    if (!owner)
      return new Response(null, { status: 401, headers: privateHeaders });

    if (!resourceId.safeParse(id).success)
      return new Response(null, { status: 404, headers: privateHeaders });
    const resource =
      kind === 'space'
        ? await findOwnerSpace(db, owner, id)
        : await findOwnerReservation(db, owner, id);
    return resource
      ? Response.json(resource, { headers: privateHeaders })
      : new Response(null, { status: 404, headers: privateHeaders });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
