type ConnectionVariable = 'DATABASE_URL' | 'TEST_DATABASE_URL';

export function databaseUrl(
  variable: ConnectionVariable,
  value: string | undefined,
) {
  const missing = 'Defina ' + variable + ' com a URL do PostgreSQL.';
  const invalid =
    variable + ' deve apontar para um banco PostgreSQL com usuário e host.';

  if (!value) throw new Error(missing);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(invalid);
  }

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.username ||
    !url.hostname ||
    !/^\/[^/]+$/u.test(url.pathname) ||
    url.hash
  ) {
    throw new Error(invalid);
  }

  return url;
}

export function localDatabaseUrl(
  variable: ConnectionVariable,
  value: string | undefined,
) {
  const url = databaseUrl(variable, value);
  const expectedPath =
    variable === 'DATABASE_URL' ? '/espaco_livre' : '/postgres';

  if (
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    url.username !== 'espaco_livre' ||
    !url.password ||
    url.pathname !== expectedPath ||
    url.search
  ) {
    throw new Error(
      variable +
        ' deve usar a conexão local do EspaçoLivre (' +
        expectedPath.slice(1) +
        '), com senha e sem parâmetros.',
    );
  }

  return url;
}
