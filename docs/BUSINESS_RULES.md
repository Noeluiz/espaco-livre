# Regras de negócio

Regras do MVP. A Etapa 3 implementa a integridade dos dados e da disponibilidade. A Etapa 4 implementa sessão e titularidade no portal inicial de proprietários.

## Acesso e privacidade

- Cada proprietário pode gerenciar somente os próprios espaços e reservas. O servidor deve verificar o vínculo do proprietário com o recurso em todas as operações protegidas.
- Clientes podem solicitar reservas sem criar conta no MVP.
- Dados pessoais dos clientes não podem ficar públicos. Consultas públicas de disponibilidade devem devolver apenas os dados necessários à consulta.

## Gestão e visibilidade de espaços

- O proprietário cadastra e edita apenas espaços da própria conta. Um espaço tem capacidade positiva, diária em centavos e cidade e UF informadas pelo formulário.
- Um espaço pode ficar inativo durante a preparação do cadastro. A confirmação de ativação permite sua visibilidade quando o catálogo estiver disponível. Desativar preserva as reservas, os pagamentos e os registros de ocupação e histórico.
- As comodidades são selecionadas de um catálogo compartilhado. A primeira foto na ordem escolhida é usada como capa. [Fluxos da Etapa 5](SPACE_MANAGEMENT.md)

## Disponibilidade e confirmação

- Uma solicitação pendente não garante disponibilidade nem ocupa o horário como uma reserva confirmada.
- Reservas confirmadas no mesmo espaço não podem ocupar períodos sobrepostos.
- Bloqueios manuais impedem reservas no respectivo espaço e período.
- A confirmação deve validar a disponibilidade no servidor de forma atômica. A proteção deve usar restrições no PostgreSQL para impedir conflitos mesmo sob concorrência. O modelo precisa coordenar reservas confirmadas e bloqueios manuais dentro da mesma garantia de disponibilidade.
- O cancelamento deve preservar o histórico da reserva e, conforme os critérios de aceite do Miro, liberar o período antes ocupado.
- Reservas começam pendentes. Uma pendente pode ser confirmada, recusada ou cancelada. Uma confirmada pode ser cancelada ou concluída. A conclusão conserva a ocupação histórica, e a mudança de espaço ou período só é aceita enquanto a solicitação está pendente.
- Os períodos usam intervalos semiabertos `[início, fim)` com instantes finitos em `timestamptz`. Assim, períodos adjacentes podem coexistir. O fuso inicial de apresentação é `America/Sao_Paulo`.
- A liberação de um bloqueio manual preenche `released_at`, preservando a linha. O contrato preliminar do Miro usa `DELETE` para liberar bloqueios na futura API. O efeito previsto no banco é essa atualização.

## Valores e pagamentos

- Valores monetários devem ser armazenados em centavos, como inteiros.
- Pagamentos serão registrados manualmente no MVP.

## Decisões para futuras etapas

Intervalos opcionais de preparação e protocolo público de consulta dependem dos fluxos futuros. Critérios de aceite no Miro · [Implementação do banco](DATABASE.md)
