# Banco de dados local

A Etapa 3 usa PostgreSQL 18.7, Drizzle ORM, Drizzle Kit e o driver Node `pg`. O Docker Compose cria o serviço `postgres` no projeto `espaco-livre-database`, com volume próprio e porta `127.0.0.1:55432`. O volume é montado em `/var/lib/postgresql`, conforme a convenção da imagem oficial para PostgreSQL 18. [Imagem oficial PostgreSQL](https://hub.docker.com/_/postgres)

## Preparar e acessar

Com o Docker Desktop em execução, use os comandos na raiz do projeto. Se `.env` já existir, confira as entradas sem sobrescrevê-lo.

```powershell
Copy-Item -LiteralPath .env.example -Destination .env
npm run db:up
npm run db:migrate
npm run db:seed
npm run db:psql
```

Antes de iniciar o container pela primeira vez, escolha uma senha local e use o mesmo valor em `POSTGRES_PASSWORD` e nas duas URLs. Para trocar a porta, ajuste `POSTGRES_PORT`, `DATABASE_URL` e `TEST_DATABASE_URL`. O Compose lê `.env`. Os scripts Node também aceitam `.env.local`, e as variáveis já definidas no processo têm precedência.

| Comando                                         | Efeito                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run db:up`                                 | Inicia somente o serviço local e aguarda o healthcheck.                                     |
| `npm run db:down`                               | Para o serviço e conserva o volume e os dados.                                              |
| `npm run db:psql`                               | Abre o terminal PostgreSQL no banco `espaco_livre`. Use `\q` para sair.                     |
| `npm run db:generate -- --name=<nome>`          | Gera uma migration do schema TypeScript para revisão.                                       |
| `npm run db:generate -- --custom --name=<nome>` | Abre uma migration SQL versionada para recursos especiais.                                  |
| `npm run db:migrate`                            | Aplica somente migrations ainda pendentes ao banco de desenvolvimento.                      |
| `npm run db:seed`                               | Adiciona registros fictícios em transação, preservando registros já criados.                |
| `npm run test:integration`                      | Cria um banco PostgreSQL temporário vazio, migra, testa e remove exclusivamente esse banco. |

O valor de `TEST_DATABASE_URL` aponta para o banco de manutenção `postgres` usando a conta local do projeto. Cada execução verifica o usuário e o banco conectados e cria outro banco com nome aleatório `espaco_livre_test_…` a partir de `template0`. A suíte utiliza conexões independentes e confirma o bloqueio com `pg_blocking_pids()` antes de efetivar ou reverter a primeira transação.

## Migrations

- `drizzle/0000_initial_schema.sql` cria tabelas, enums, chaves, índices e checks. O schema TypeScript é a fonte do SQL gerado pelo Drizzle Kit.
- `drizzle/0001_reservation_integrity.sql` instala `btree_gist`, aplica a exclusão de períodos e define os gatilhos de status, histórico e atualização. O SQL explícito cobre recursos específicos do PostgreSQL.
- `drizzle/0002_owner_authentication.sql` acrescenta campos de compatibilidade ao usuário e quatro tabelas para contas, sessões, verificações e limites.
- `drizzle/0003_space_management.sql` acrescenta categoria, endereço, cidade, UF e regras de utilização a `spaces`, preservando as 13 tabelas. [Gestão de espaços](SPACE_MANAGEMENT.md)
- `drizzle/0004_public_catalog.sql` acrescenta o par aproximado opcional e índices parciais de espaços ativos. [Catálogo público](PUBLIC_CATALOG.md)
- `drizzle/0005_booking_requests.sql` acrescenta convidados, tipo de evento, cotação e idempotência à reserva, preservando as linhas existentes. [Reservas](BOOKING_MANAGEMENT.md)
- `drizzle/0006_finance_ledger.sql` acrescenta informações de auditoria em pagamentos e gatilhos para saldo e estorno. [Financeiro](FINANCIAL_MANAGEMENT.md)

Mantenha os arquivos SQL e o diretório `drizzle/meta` no Git. Registre evoluções em uma nova migration e aplique-a em um banco vazio durante os testes. O fluxo usa geração e aplicação de migrations versionadas.

## Integridade e concorrência

O PostgreSQL guarda instantes em `timestamptz`. Para apresentar ou construir horários a partir de uma data e de uma hora locais, use o fuso inicial `America/Sao_Paulo`. O modelo usa intervalos `[início, fim)` e verifica que os instantes sejam finitos e que o início preceda o fim.

Uma alteração de `pending` para `confirmed` insere automaticamente a ocupação do mesmo espaço e período. A constraint `occupancies_no_overlap` usa o operador `&&` de `tstzrange` em um índice GiST, combinando igualdade do espaço via `btree_gist`. Como bloqueios e reservas escrevem na mesma tabela, a regra também coordena operações de origens diferentes.

Se outra transação mantiver uma ocupação conflitante ainda sem commit, o PostgreSQL espera. Após o commit concorrente, uma repetição conflitante falha com SQLSTATE `23P01`. Após um rollback concorrente, a gravação que aguardava pode prosseguir. Status, ocupação e histórico fazem parte da mesma transação. Uma consulta de disponibilidade pode ajudar a interface, e a decisão final depende do banco. [Tipos de intervalo e restrições de exclusão no PostgreSQL](https://www.postgresql.org/docs/18/rangetypes.html#RANGETYPES-CONSTRAINT)

| Alteração                        | Efeito no calendário e no histórico                                         |
| -------------------------------- | --------------------------------------------------------------------------- |
| Criar solicitação                | Registra `pending` no histórico e deixa o período disponível.               |
| Confirmar                        | Cria ocupação e registra `confirmed`.                                       |
| Cancelar uma confirmada          | Remove a ocupação derivada e conserva a reserva e o histórico.              |
| Recusar ou cancelar uma pendente | Registra o estado terminal e mantém a ausência de ocupação.                 |
| Concluir uma confirmada          | Registra `completed` e mantém o período ocupado no histórico do calendário. |
| Liberar bloqueio manual          | Preenche `released_at` e preserva a linha com o motivo.                     |

O banco permite modificar espaço e período enquanto a solicitação está pendente. O painel desta etapa opera as transições concedidas ao proprietário e usa bloqueio da linha da reserva durante a atualização. As transições e o resultado de conflitos são decididos pelo banco. Uma eventual remarcação futura precisa de um fluxo explícito, como cancelar e criar outra solicitação.

## Isolamento e credenciais

O ponto de entrada para futuros Server Components ou Route Handlers fica em `src/server/db/index.ts`, protegido por `server-only`. Os scripts Node usam o driver diretamente com validação do destino local. As URLs ficam em arquivos ignorados pelo Git. Os comandos de seed e de migrations restringem o banco de destino a `espaco_livre`. O seed usa UUIDs reservados e contatos `example.test`.

O PostgreSQL local usa a conta do Compose. A autorização por proprietário fica no servidor. A solicitação pública usa origem validada, idempotência e limites de envio. [Autenticação](AUTHENTICATION.md) · [Reservas](BOOKING_MANAGEMENT.md)
