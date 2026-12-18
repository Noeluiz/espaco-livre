# Modelo de dados

O modelo de reservas usa nove tabelas. Os bloqueios manuais e as ocupações derivadas das reservas compartilham `occupancies`. Proprietários são representados em `users`, e os clientes informam seus dados de contato na própria reserva.

```mermaid
erDiagram
    USERS ||--o{ SPACES : possui
    SPACES ||--o{ SPACE_IMAGES : exibe
    SPACES ||--o{ SPACE_AMENITIES : oferece
    AMENITIES ||--o{ SPACE_AMENITIES : classifica
    SPACES ||--o{ RESERVATIONS : recebe
    SPACES ||--o{ OCCUPANCIES : ocupa
    RESERVATIONS o|..o| OCCUPANCIES : gera
    RESERVATIONS ||--|{ RESERVATION_STATUS_HISTORY : registra
    RESERVATIONS ||--o{ PAYMENTS : recebe

    USERS {
        uuid id PK
        text email UK
        text name
    }
    SPACES {
        uuid id PK
        uuid owner_id FK
        text slug UK
        integer capacity
        integer price_cents
        text time_zone
        boolean is_active
    }
    SPACE_IMAGES {
        uuid id PK
        uuid space_id FK
        text url
        integer position
    }
    AMENITIES {
        uuid id PK
        text slug UK
        text name
    }
    SPACE_AMENITIES {
        uuid space_id PK, FK
        uuid amenity_id PK, FK
    }
    RESERVATIONS {
        uuid id PK
        uuid space_id FK
        text customer_email
        timestamptz starts_at
        timestamptz ends_at
        reservation_status status
        integer price_cents
    }
    OCCUPANCIES {
        uuid id PK
        uuid space_id FK
        uuid reservation_id FK, UK "Opcional no bloqueio manual"
        timestamptz starts_at
        timestamptz ends_at
        timestamptz released_at
    }
    RESERVATION_STATUS_HISTORY {
        integer id PK
        uuid reservation_id FK
        reservation_status previous_status
        reservation_status status
        timestamptz created_at
    }
    PAYMENTS {
        uuid id PK
        uuid reservation_id FK
        integer amount_cents
        payment_method method
        timestamptz paid_at
    }
```

| Tabela                          | Regras principais                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                         | Identidade de proprietário com e-mail único sem distinção de maiúsculas e `archived_at` opcional.                                     |
| `spaces`                        | Um proprietário, slug exclusivo, capacidade positiva, preço não negativo, fuso de apresentação e indicador de ativo.                  |
| `space_images`                  | Metadados de imagens. Cada posição é única dentro do espaço, com texto alternativo obrigatório.                                       |
| `amenities` e `space_amenities` | Catálogo único por slug e associação N:N com chave primária composta.                                                                 |
| `reservations`                  | Nome e e-mail do cliente, telefone e observações opcionais, espaço, período, preço acordado em centavos e status.                     |
| `occupancies`                   | Bloqueio manual com motivo ou ocupação vinculada a uma reserva. O vínculo é único e deve corresponder ao espaço e período da reserva. |
| `reservation_status_history`    | Histórico só de adição. A criação da reserva e cada transição válida acrescentam uma linha.                                           |
| `payments`                      | Registro manual com valor positivo em centavos, data, método e referência opcional. Uma reserva pode receber vários pagamentos.       |

As tabelas mutáveis têm `created_at` e `updated_at`. Os vínculos de comodidade e o histórico registram somente a criação. Os índices compostos cobrem listas de reservas por espaço, status e início, leitura de ocupações por espaço e início, pagamentos por reserva e data e histórico por reserva e identificador. A exclusão GiST sustenta a garantia de disponibilidade.

Use `spaces.is_active` para desativar um espaço, `users.archived_at` para indicar arquivamento e `occupancies.released_at` para liberar um bloqueio manual. As chaves estrangeiras usam `RESTRICT` para evitar exclusões em cascata de registros relacionados. Uma reserva cancelada conserva sua linha, seu histórico e os registros de pagamentos. [Comportamento das migrations e da concorrência](DATABASE.md)

Os protótipos orientaram o uso de contato e observações na solicitação, imagens e comodidades no cadastro, motivo no bloqueio e lançamentos manuais no financeiro. [Reservas](BOOKING_MANAGEMENT.md) · [Gestão de espaços](SPACE_MANAGEMENT.md) · [Gestão financeira](FINANCIAL_MANAGEMENT.md)

A Etapa 4 acrescenta `auth_accounts` e `auth_sessions`, com vínculos de vários registros para um usuário. A tabela `auth_verifications` integra o schema do adaptador. A tabela `auth_login_attempts` mantém os contadores com expiração. [Migration e fluxo de autenticação](AUTHENTICATION.md)

A Etapa 5 acrescenta `category`, `address`, `city`, `state` e `usage_rules` a `spaces`. Os campos são anuláveis para manter registros anteriores válidos. Os uploads usam referências opacas em `space_images.url`. A menor posição representa a capa. [Contrato de espaços e imagens](SPACE_MANAGEMENT.md)

A Etapa 6 usa `spaces.is_active` como critério de publicação e acrescenta `public_latitude_tenths` e `public_longitude_tenths`. O par é opcional, arredondado a 0,1° e verificado pelo PostgreSQL. Os limites em décimos são −900 a 900 e −1800 a 1800. Índices parciais apoiam faixa de preço e localização para espaços ativos. [Projeção pública e privacidade](PUBLIC_CATALOG.md)

A migration `0005_booking_requests` acrescenta campos anuláveis em `reservations` para convidados, tipo de evento, diária, quantidade de diárias, chave de submissão exclusiva e impressão digital do pedido. A nulabilidade preserva as reservas anteriores. Quando há cotação, a quantidade e a diária devem existir juntas e reproduzir `price_cents`. Quando há chave de submissão, seu resumo é obrigatório. A referência pública usa o `id` já gerado aleatoriamente. [Reservas e disponibilidade](BOOKING_MANAGEMENT.md)

A migration `0006_finance_ledger` mantém a tabela `payments` e acrescenta `notes`, `recorded_by`, `reversed_at`, `reversed_by`, `reversal_reason` e `reversal_key`. O estorno possui motivo, momento, autor e chave exclusiva. Os campos originais permanecem disponíveis. Um gatilho impede recebimentos vigentes acima do valor da reserva e outro limita a atualização ao registro do estorno. [Gestão financeira](FINANCIAL_MANAGEMENT.md)
