import { z } from 'zod';

export function authSettings(env: NodeJS.ProcessEnv = process.env) {
  if (env.NODE_ENV === 'production' && env.AUTH_DEMO_PASSWORD?.trim())
    throw new Error('Remova AUTH_DEMO_PASSWORD do ambiente de produção.');
  const secret = z
    .string()
    .regex(/^[A-Za-z0-9_-]{43,}$/u)
    .safeParse(env.AUTH_SECRET);
  if (!secret.success)
    throw new Error(
      'Defina AUTH_SECRET com pelo menos 32 bytes aleatórios em base64url.',
    );

  const configured = z
    .url({ protocol: /^https?$/u })
    .safeParse(env.AUTH_BASE_URL);
  if (!configured.success)
    throw new Error('Defina AUTH_BASE_URL com a origem da aplicação.');

  const url = new URL(configured.data);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' && (!local || env.NODE_ENV === 'production'))
  ) {
    throw new Error(
      'AUTH_BASE_URL deve ser uma origem HTTPS. HTTP é aceito apenas no loopback fora de produção.',
    );
  }

  return {
    secret: secret.data,
    origin: url.origin,
    secureCookies: url.protocol === 'https:',
  };
}

export type AuthSettings = ReturnType<typeof authSettings>;

export function demoAccountBlocked(
  email: string,
  env: NodeJS.ProcessEnv = process.env,
) {
  return (
    env.NODE_ENV === 'production' &&
    email.toLowerCase().endsWith('@example.test')
  );
}
