# Reservas e disponibilidade

A confirmação pública apresenta um código copiável no formato `EL-XXXX-XXXX-XXXX`, derivado dos 12 últimos dígitos hexadecimais do UUID. **Referência completa** exibe o UUID da solicitação. O código e o UUID funcionam nas buscas administrativas com o escopo de titularidade existente. Se duas reservas tiverem o mesmo código curto, a busca lista ambas e o UUID distingue cada uma. Os calendários exibem o dia selecionado e os limites do período, preservando as regras de fuso do espaço.

Na página de um espaço ativo, o visitante escolhe o primeiro e o último dia, indica os convidados e envia nome, e-mail, telefone, tipo de evento e observações opcionais. Uma única data corresponde a uma diária. A confirmação informa o valor calculado pelo servidor. A solicitação nasce pendente, e a confirmação depende do proprietário.

No painel, **Reservas** permite buscar por referência ou nome, filtrar por espaço, status e intervalo, ordenar e navegar pelas páginas. Os detalhes exibem período, contato, valor e histórico ao proprietário do espaço. O **Calendário de ocupação** separa pendentes, confirmadas, concluídas e bloqueios manuais. Selecionar um dia mostra os eventos e permite abrir os detalhes da reserva ou liberar um bloqueio. [Rotas e módulos](ARCHITECTURE.md)

## Diárias e fuso

A interface usa datas civis no formato `AAAA-MM-DD` e inclui as duas datas escolhidas. O servidor converte o início para a meia-noite local do primeiro dia e o fim para a meia-noite local do dia seguinte à última diária. A coluna `spaces.time_zone` define o fuso do espaço. O PostgreSQL converte pela regra IANA com `AT TIME ZONE` e persiste em `timestamptz`. Assim, `[início, fim)` permite intervalos adjacentes. Uma ocupação antiga de algumas horas torna indisponível a diária civil que intercepta. As datas são limitadas de hoje, no fuso do espaço, até os próximos 365 dias, com no máximo 30 diárias por solicitação ou bloqueio.

A consulta pública faz uma leitura consistente e devolve somente a data local corrente, o limite da janela e os dias indisponíveis. O calendário consulta o servidor ao abrir, trocar de mês e atualizar manualmente. A solicitação reaplica as regras, valida atividade e capacidade e consulta as ocupações atuais. O preço por diária vem do cadastro e a reserva armazena o total, a quantidade de diárias e a diária acordada. O calendário público omite razões de bloqueio, status de clientes, contatos e identificadores de ocupação. [Modelo de dados](DATA_MODEL.md)

## Ciclo de vida

| Origem                           | Destinos                          | Efeito                                                                         |
| -------------------------------- | --------------------------------- | ------------------------------------------------------------------------------ |
| Pendente                         | Confirmada, recusada ou cancelada | A confirmação insere a ocupação. Recusa e cancelamento encerram a solicitação. |
| Confirmada                       | Cancelada ou concluída            | Cancelar libera o período. Concluir após o fim preserva a ocupação histórica.  |
| Recusada, cancelada ou concluída | Estado terminal                   | O registro e o histórico permanecem disponíveis ao proprietário.               |

O PostgreSQL registra o histórico e sincroniza a ocupação dentro da transação. Confirmações concorrentes para datas sobrepostas e a disputa com bloqueios usam a mesma restrição de exclusão GiST. Uma falha reverte status, ocupação e histórico. Outras solicitações continuam pendentes até decisão do proprietário. Cada ação repetida para o mesmo estado é idempotente, e liberar um bloqueio preenche `released_at` na linha original. [Integridade do banco](DATABASE.md) · [Tipos de intervalo no PostgreSQL](https://www.postgresql.org/docs/18/rangetypes.html)

## Operação pública e privacidade

O envio aceita JSON de até 8 KiB com origem igual a `AUTH_BASE_URL`, valida um contrato estrito com Zod e usa uma chave aleatória de idempotência. Repetir a chave com o mesmo conteúdo devolve a mesma referência. Reutilizá-la com outra solicitação é recusado. Uma submissão idêntica ainda pendente ou confirmada também é recusada se chegar com outra chave. A verificação roda sob bloqueio do registro do espaço. A referência é o UUID aleatório da reserva, sem consulta pública por ID.

O campo invisível e os limites de 120 envios globais, 35 por espaço e seis por contato a cada dez minutos reduzem abuso. Os contadores reutilizam o mecanismo do login com chaves separadas. O e-mail do contador é representado por HMAC. Os limites podem ser compartilhados pelos usuários do mesmo espaço e ainda admitem abuso distribuído. A proteção desta etapa opera localmente e sem verificação externa de contato. [Proteção de origem no OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

As rotas administrativas validam sessão e titularidade. A busca por cliente envia os dados em JSON para evitar nomes na URL. O contato aparece apenas nos detalhes protegidos e as respostas interativas usam `private, no-store`. As mensagens de erro são genéricas quando há falha de infraestrutura e preservam os detalhes internos da consulta.

## Revisão local

Execute `npm run db:migrate` e `npm run db:seed`. A demonstração mantém os fixtures anteriores e acrescenta solicitações e bloqueios com datas relativas à primeira execução. A reexecução conserva os estados já existentes. A configuração de revisão usa a origem `http://127.0.0.1:3003`. Os dados de contato nos exemplos são fictícios.

Os testes integram PostgreSQL real com conexões independentes para confirmar disputa entre reservas e entre reserva e bloqueio, rollback e isolamento. Os fluxos Chromium percorrem o calendário, o envio público, a confirmação e os bloqueios administrativos. As capturas de revisão ficam em `out/booking-review/`.
