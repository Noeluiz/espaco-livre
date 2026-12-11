# Gestão de espaços

O cadastro e a edição agrupam dados do espaço, localização, fotos, visibilidade e comodidades. No editor de imagens, as ações de capa, ordenação e remoção ficam abaixo da miniatura e do texto alternativo nas larguras menores.

O proprietário autenticado acessa [Meus espaços](http://127.0.0.1:3003/admin/espacos) para consultar, cadastrar e editar seus locais. A listagem combina busca por trecho do nome, filtro de status e páginas de oito registros. A ordem usa nome e UUID. Os filtros ficam na URL e são preservados durante a paginação. Uma nova busca volta à primeira página.

## Cadastro, edição e visibilidade

- Em **Cadastrar espaço**, informe nome, descrição, cidade, UF, capacidade e preço da diária. Categoria, endereço completo, regras de utilização, comodidades e fotos são opcionais. A categoria é texto livre. A capacidade deve ser um inteiro positivo. O preço aceita a escrita em reais no padrão brasileiro, é guardado em centavos inteiros e aparece formatado em pt-BR. O preço zero é permitido.
- A página de edição permite alterar os mesmos campos. Uma linha antiga sem localização ainda aparece na listagem como “Localização não informada”. Preencha cidade e UF ao salvar sua próxima edição.
- Novos espaços começam **inativos** no formulário. O proprietário pode ativá-los ou desativá-los mediante confirmação. A interface representa os dois estados de `spaces.is_active`. A primeira etapa do fluxo pode ser salva como inativa e retomada depois. Inativar preserva o espaço, as reservas, as ocupações, os pagamentos e os históricos. A Etapa 5 registra a elegibilidade para visibilidade pública. O catálogo fica para uma etapa futura.
- As comodidades vêm de um catálogo compartilhado. A edição atualiza apenas os vínculos da tabela `space_amenities`. A chave composta impede duplicatas. O seed acrescenta piscina, churrasqueira, Wi-Fi, banheiros e área coberta às opções anteriores.

O fluxo segue a hierarquia do Miro e as telas Meus espaços e Cadastro e edição. Em telas estreitas, as linhas se reorganizam para manter os campos e as ações visíveis.

## Arquitetura e contratos

Os Server Components de `/admin/espacos`, `/admin/espacos/novo` e `/admin/espacos/[id]` consultam o módulo `src/features/spaces` depois de validar a sessão. O formulário de cliente usa estado do React para os campos, a seleção de comodidades e a prévia da galeria. O schema Zod compartilhado valida no cliente e no servidor. A autorização é aplicada no servidor também ao escrever e servir mídia.

| Operação       | Contrato                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cadastro       | `POST /api/owner/spaces` com `multipart/form-data` e um UUID no cabeçalho `Idempotency-Key`. Repetir o mesmo cadastro com a mesma chave retorna o mesmo espaço da conta. |
| Edição         | `PATCH /api/owner/spaces/[id]` com o mesmo formato e a revisão recebida na abertura do formulário. Uma revisão desatualizada retorna `409`.                              |
| Imagem privada | `GET /api/owner/spaces/[id]/images/[image]` verifica sessão, espaço e imagem na mesma consulta. Entrega WebP com `private, no-store` e `nosniff`.                        |

O campo `space` do multipart contém JSON com os campos de `spaceInput`, os UUIDs das comodidades e uma lista ordenada de imagens. Uma foto existente usa `{kind: "stored", id, altText}`. Uma foto nova usa `{kind: "upload", id, altText}` e uma parte binária chamada `image:<id>`. Os identificadores das fotos novas vinculam as partes da requisição. O servidor gera os identificadores persistidos e as chaves de arquivo. O sucesso da gravação retorna `{id}`. Os erros de validação podem incluir `{message, fields}`.

A sessão determina o proprietário do cadastro e delimita a busca, a consulta individual, a escrita e a leitura de mídia. O contrato rejeita `ownerId`. As escritas exigem a origem configurada em `AUTH_BASE_URL`. Sessão ausente retorna `401`. Uma imagem ou espaço ausente ou de outra conta retorna `404`.

## Upload e consistência

- A galeria aceita até seis fotos em JPEG, PNG ou WebP de até 4 MiB cada. O servidor limita a leitura do multipart, verifica assinatura e MIME, decodifica com Sharp, limita a 20 megapixels e recodifica em WebP de no máximo 1.600 px em cada eixo, sem copiar metadados. O texto alternativo é obrigatório. A ordem é persistida nas posições. A primeira foto é a capa. [API de decodificação do Sharp](https://sharp.pixelplumbing.com/api-constructor/)
- O adaptador `SpaceImageStorage` guarda binários em `.local/space-images/development`, fora do Git e da pasta pública. O banco armazena uma referência opaca em `space_images.url`. O adaptador aceita somente chaves com formato conhecido e jamais lê URLs externas. Os assets fictícios versionados são tratados como referências `demo:`. O navegador recebe as imagens reais pela rota autenticada.
- A edição bloqueia a linha do espaço e compara a revisão antes de escrever. A gravação dos campos, das comodidades e dos metadados das imagens usa uma transação. Os novos arquivos são gravados com chaves exclusivas antes de vincular seus metadados. Uma falha antes do commit reverte o banco e tenta remover somente os arquivos novos daquela operação. Arquivos substituídos são removidos depois de um commit confirmado. A antiga capa e os demais vínculos continuam válidos durante um rollback.
- Se a conexão cair durante o commit, os novos arquivos são preservados até a reconciliação. Falhas de remoção também podem deixar arquivos órfãos. Para reconciliar, pare o servidor e os processos de escrita, faça backup, compare os UUIDs dos WebP da pasta local com as referências `local:` de `space_images.url` e remova somente arquivos sem referência. Uma referência sem arquivo exige restauração do backup ou substituição pelo formulário. As fotos `demo:` permanecem com o código.

O Sharp 0.35.6, já presente no lockfile como dependência do Next.js, foi declarado diretamente para validar o conteúdo e recodificar as fotos no servidor. As fotos fictícias em [demo](../src/features/spaces/demo) foram geradas com ImageGen para o projeto. Os pedidos descreviam uma chácara brasileira com piscina e varanda de madeira e um salão brasileiro com luz natural e vista para um jardim. Nenhuma foto representa uma propriedade real de demonstração.

## Banco local, testes e produção

A migration `0003_space_management.sql` acrescenta campos opcionais de categoria, endereço, cidade, UF e regras a `spaces`. As 13 tabelas e as restrições anteriores permanecem. Aplique `npm run db:migrate` e `npm run db:seed` antes de navegar. O seed acrescenta espaços fictícios e completa a localização dos exemplos legados que ainda não têm cidade. Uma nova execução preserva edições e remoções de fotos.

Execute `npm run test:integration` para testar a persistência usando PostgreSQL real isolado. Execute `npm run test:e2e:auth -- space-management` para testar somente a gestão em Chromium desktop e mobile. Os testes de navegador usam banco e diretório de imagens temporários.

Para produção, implemente um adaptador de armazenamento de objetos privado, aplique controle de vazão e cotas no upload e defina monitoramento, backup e reconciliação periódica. O disco local atende ao desenvolvimento em uma única instância.
