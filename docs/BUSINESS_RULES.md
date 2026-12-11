# Regras de negócio

Requisitos planejados para o MVP. A Etapa 1 documenta essas regras.

## Acesso e privacidade

- Cada proprietário pode gerenciar somente os próprios espaços e reservas. O servidor deve verificar o vínculo do proprietário com o recurso em todas as operações protegidas.
- Clientes podem solicitar reservas sem criar conta no MVP.
- Dados pessoais dos clientes não podem ficar públicos. Consultas públicas de disponibilidade devem devolver apenas os dados necessários à consulta.

## Disponibilidade e confirmação

- Uma solicitação pendente não garante disponibilidade nem ocupa o horário como uma reserva confirmada.
- Reservas confirmadas no mesmo espaço não podem ocupar períodos sobrepostos.
- Bloqueios manuais impedem reservas no respectivo espaço e período.
- A confirmação deve validar a disponibilidade no servidor de forma atômica. A proteção deve usar restrições no PostgreSQL para impedir conflitos mesmo sob concorrência. O modelo precisa coordenar reservas confirmadas e bloqueios manuais dentro da mesma garantia de disponibilidade.
- O cancelamento deve preservar o histórico da reserva e, conforme os critérios de aceite do Miro, liberar o período antes ocupado.

## Valores e pagamentos

- Valores monetários devem ser armazenados em centavos, como inteiros.
- Pagamentos serão registrados manualmente no MVP.

## Definições antes de modelar os dados

O modelo preliminar do Miro propõe intervalos semiabertos `início, fim)` para permitir que uma reserva comece no instante em que outra termina. Validar o fuso de referência, a precisão dos horários e as políticas de confirmação, bloqueio e cancelamento antes de modelar os dados. [Critérios de aceite · Modelo de dados e integridade
