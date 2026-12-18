import { expect, test } from 'vitest';
import { privacyContact } from '@/features/legal/contact';
import { publicIndexing, publicPageMetadata } from '@/server/public-metadata';

const published = {
  NODE_ENV: 'production',
  AUTH_BASE_URL: 'https://eventos.example.org',
  PUBLIC_INDEXING: '1',
} as const;

test('bloqueia indexação em demonstrações e origens locais mesmo com a opção pública ativa', () => {
  expect(publicIndexing(published)?.origin).toBe(published.AUTH_BASE_URL);
  expect(
    publicIndexing({ ...published, PUBLIC_DEMO_MODE: '1' }),
  ).toBeUndefined();
  for (const host of [
    '127.0.0.2',
    '192.168.1.5',
    'lab.internal',
    'localhost.',
    'demo.test',
  ]) {
    expect(
      publicIndexing({ ...published, AUTH_BASE_URL: 'https://' + host }),
    ).toBeUndefined();
  }
});

test('mantém canônico e compartilhamento no domínio configurado e proíbe indexação de ficha fictícia', () => {
  const page = {
    title: 'Espaço fictício',
    description: 'Demonstração',
    path: '/espacos/fixture',
    indexable: false,
  };
  expect(publicPageMetadata(page, published)).toMatchObject({
    alternates: {
      canonical: new URL('/espacos/fixture', published.AUTH_BASE_URL),
    },
    robots: { index: false, follow: false },
    openGraph: {
      images: [
        {
          url: new URL('/brand/compartilhamento.jpg', published.AUTH_BASE_URL),
          width: 1200,
          height: 630,
        },
      ],
    },
  });
  expect(
    publicPageMetadata(page, { AUTH_BASE_URL: 'https://x.test/?a=1' })
      .alternates,
  ).toBeUndefined();
});

test('mostra o canal de privacidade só quando um endereço configurado é válido', () => {
  expect(privacyContact({})).toBeUndefined();
  expect(
    privacyContact({
      PRIVACY_CONTACT_EMAIL: 'responsavel\nBcc: pessoa@example.test',
    }),
  ).toBeUndefined();
  expect(
    privacyContact({ PRIVACY_CONTACT_EMAIL: '  privacidade@example.test  ' }),
  ).toBe('privacidade@example.test');
});
