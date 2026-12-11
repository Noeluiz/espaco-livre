import { randomBytes } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import {
  ownerCredentials,
  provisioningPassword,
} from '../../src/lib/owner-credentials';
import { authSettings } from '../../src/server/auth/settings';

describe('Dados do portal do proprietário', () => {
  test('normaliza somente o e-mail e rejeita destinos e campos extras', () => {
    expect(
      ownerCredentials.parse({
        email: '  SERRA@EXAMPLE.TEST  ',
        password: ' senha ',
      }),
    ).toEqual({ email: 'serra@example.test', password: ' senha ' });
    expect(
      ownerCredentials.safeParse({
        email: 'serra@example.test',
        password: 'demo',
        callbackURL: '/admin',
      }).success,
    ).toBe(false);
  });

  test('limita a senha recebida e exige pelo menos doze caracteres no provisionamento', () => {
    expect(
      ownerCredentials.safeParse({
        email: 'serra@example.test',
        password: 'x'.repeat(129),
      }).success,
    ).toBe(false);
    expect(provisioningPassword.safeParse('curta').success).toBe(false);
  });

  test('permite HTTP somente no loopback fora de produção', () => {
    const AUTH_SECRET = randomBytes(32).toString('base64url');
    expect(
      authSettings({
        AUTH_SECRET,
        AUTH_BASE_URL: 'http://127.0.0.1:3003',
        NODE_ENV: 'development',
      }).secureCookies,
    ).toBe(false);
    expect(() =>
      authSettings({
        AUTH_SECRET,
        AUTH_BASE_URL: 'http://127.0.0.1:3003',
        NODE_ENV: 'production',
      }),
    ).toThrow(/HTTPS/u);
    expect(() =>
      authSettings({
        AUTH_SECRET,
        AUTH_BASE_URL: 'http://fora.example.test',
        NODE_ENV: 'test',
      }),
    ).toThrow(/HTTPS/u);
    expect(
      authSettings({
        AUTH_SECRET,
        AUTH_BASE_URL: 'https://portal.example.test',
        NODE_ENV: 'production',
      }).secureCookies,
    ).toBe(true);
  });
});
