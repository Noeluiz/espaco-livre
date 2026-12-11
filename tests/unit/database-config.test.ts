import { describe, expect, test } from 'vitest';
import { databaseUrl, localDatabaseUrl } from '../../src/server/db/config';

describe('Configuração de conexão PostgreSQL', () => {
  test('aceita uma URL PostgreSQL local com banco explícito', () => {
    const url = localDatabaseUrl(
      'DATABASE_URL',
      'postgresql://espaco_livre:senha-ficticia@127.0.0.1:55432/espaco_livre',
    );
    expect([url.hostname, url.port, url.pathname]).toEqual([
      '127.0.0.1',
      '55432',
      '/espaco_livre',
    ]);
  });

  test('rejeita URLs inválidas sem repetir o valor informado', () => {
    expect(() => databaseUrl('DATABASE_URL', undefined)).toThrow(
      'Defina DATABASE_URL',
    );
    expect(() =>
      databaseUrl('DATABASE_URL', 'https://valor-privado.example.test/db'),
    ).toThrow(
      'DATABASE_URL deve apontar para um banco PostgreSQL com usuário e host.',
    );
  });

  test.each([
    'postgresql://espaco_livre:senha-ficticia@banco.example.test/postgres',
    'postgresql://espaco_livre:senha-ficticia@127.0.0.1/espaco_livre',
    'postgresql://espaco_livre:senha-ficticia@127.0.0.1/postgres?host=banco.example.test',
  ])(
    'recusa destinação de teste fora da conexão local de manutenção',
    (value) => {
      expect(() => localDatabaseUrl('TEST_DATABASE_URL', value)).toThrow(
        'TEST_DATABASE_URL deve usar a conexão local',
      );
    },
  );
});
