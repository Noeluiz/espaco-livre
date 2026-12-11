export function publicSiteOrigin(env: NodeJS.ProcessEnv = process.env) {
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

export function publicIndexing(env: NodeJS.ProcessEnv = process.env) {
  if (env.NODE_ENV !== 'production' || env.PUBLIC_INDEXING !== '1') return;
  const origin = publicSiteOrigin(env);
  if (origin && !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname))
    return origin;
}
