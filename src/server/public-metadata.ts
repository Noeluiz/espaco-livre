import { isIP } from 'node:net';
import type { Metadata } from 'next';

export const privateRobots = { index: false, follow: false } as const;

export function publicSiteOrigin(
  env: Partial<NodeJS.ProcessEnv> = process.env,
) {
  try {
    const url = new URL(env.AUTH_BASE_URL ?? '');
    if (
      (url.protocol === 'https:' ||
        (url.protocol === 'http:' &&
          env.NODE_ENV !== 'production' &&
          ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
    )
      return url;
  } catch {
    // Mantém a indexação desabilitada enquanto a origem canônica for inválida.
  }
}

export function publicIndexing(env: Partial<NodeJS.ProcessEnv> = process.env) {
  if (
    env.NODE_ENV !== 'production' ||
    env.PUBLIC_INDEXING !== '1' ||
    env.PUBLIC_DEMO_MODE === '1'
  )
    return;
  const origin = publicSiteOrigin(env);
  if (
    origin &&
    origin.hostname.includes('.') &&
    !isIP(origin.hostname) &&
    !/(?:^|\.)(?:localhost|test|invalid|example|local|internal|lan)\.?$/i.test(
      origin.hostname,
    )
  )
    return origin;
}

export function publicPageMetadata(
  options: {
    title: string;
    description: string;
    path: string;
    indexable?: boolean;
  },
  env: Partial<NodeJS.ProcessEnv> = process.env,
): Metadata {
  const { title, description, path, indexable = true } = options;
  const origin = publicSiteOrigin(env);
  const url = origin ? new URL(path, origin) : undefined;
  return {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    robots:
      indexable && publicIndexing(env)
        ? { index: true, follow: true }
        : privateRobots,
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: 'EspaçoLivre',
      title,
      description,
      url,
      images: origin
        ? [
            {
              url: new URL('/brand/compartilhamento.jpg', origin),
              width: 1200,
              height: 630,
              alt: 'EspaçoLivre — Espaços para encontros e celebrações',
            },
          ]
        : undefined,
    },
  };
}
