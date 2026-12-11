import { randomBytes } from 'node:crypto';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { expect, test, vi } from 'vitest';
import {
  previewWidth,
  readPublicPhoto,
} from '@/features/catalog/photo-variant';
import { authSettings, demoAccountBlocked } from '@/server/auth/settings';
import { publicIndexing } from '@/server/public-metadata';
import { proxy } from '@/proxy';

test('renova o nonce e aplica CSP estrita a scripts no build de produção', () => {
  vi.stubEnv('NODE_ENV', 'production');
  try {
    const request = new NextRequest('https://portal.example.org/');
    const first = proxy(request).headers.get('content-security-policy');
    const second = proxy(request).headers.get('content-security-policy');
    expect(first).toMatch(
      /script-src 'self' 'nonce-[A-Za-z0-9+/]{22}==' 'strict-dynamic'/u,
    );
    expect(first).not.toMatch(/script-src[^;]*unsafe-/u);
    expect(first).toContain("frame-ancestors 'none'");
    expect(second).not.toBe(first);
  } finally {
    vi.unstubAllEnvs();
  }
});

test('protege configuração HTTPS e credenciais fictícias na produção', () => {
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: 'production',
    AUTH_SECRET: randomBytes(32).toString('base64url'),
    AUTH_BASE_URL: 'https://portal.example.org',
  };
  expect(authSettings(env).secureCookies).toBe(true);
  expect(() =>
    authSettings({ ...env, AUTH_BASE_URL: 'http://localhost' }),
  ).toThrow('HTTPS');
  expect(() =>
    authSettings({ ...env, AUTH_DEMO_PASSWORD: 'ficticia' }),
  ).toThrow('AUTH_DEMO_PASSWORD');
  expect(demoAccountBlocked('SERRA@EXAMPLE.TEST', env)).toBe(true);
  expect(demoAccountBlocked('responsavel@example.org', env)).toBe(false);
  expect(
    demoAccountBlocked('serra@example.test', { NODE_ENV: 'development' }),
  ).toBe(false);
});

test('exige ativação explícita em origem pública HTTPS para permitir indexação', () => {
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: 'production',
    AUTH_BASE_URL: 'https://portal.example.org',
  };
  expect(publicIndexing(env)).toBeUndefined();
  expect(publicIndexing({ ...env, PUBLIC_INDEXING: '1' })?.origin).toBe(
    env.AUTH_BASE_URL,
  );
  expect(
    publicIndexing({
      ...env,
      PUBLIC_INDEXING: '1',
      AUTH_BASE_URL: 'https://127.0.0.1:3131',
    }),
  ).toBeUndefined();
});

test('limita as variantes de foto, preserva a original e compartilha o trabalho duplicado', async () => {
  expect(previewWidth('4096')).toBeNull();
  const width = previewWidth('480');
  const original = await sharp({
    create: { width: 900, height: 450, channels: 3, background: '#174d3b' },
  })
    .webp()
    .toBuffer();
  let reads = 0;
  const storage = {
    async read() {
      reads++;
      return original;
    },
    async put() {
      return 'local:fixture';
    },
    async remove() {},
  };
  const one = readPublicPhoto(storage, 'local:ficticia', width);
  const two = readPublicPhoto(storage, 'local:ficticia', width);
  expect(await one).toEqual(await two);
  expect(reads).toBe(1);
  expect(await sharp((await one)!).metadata()).toMatchObject({
    width: 480,
    height: 240,
    format: 'webp',
  });
  expect(await readPublicPhoto(storage, 'local:ficticia', null)).toEqual(
    original,
  );
});
