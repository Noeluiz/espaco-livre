# Diretrizes do EspaçoLivre

Estas diretrizes se aplicam ao repositório inteiro.

## Escopo e decisões

- Execute apenas a etapa ou mudança solicitada. Verifique o estado do trabalho em [docs/ROADMAP.md](docs/ROADMAP.md) antes de iniciar uma nova etapa.
- Preserve alterações existentes que não façam parte da tarefa. Prefira mudanças pequenas que possam ser revisadas e verificadas de forma independente.
- Consulte as referências e as regras aplicáveis. Registre as lacunas de acesso ou de definição e confirme com o responsável as decisões de produto que alterem o comportamento esperado.
- Justifique novas dependências e mudanças de arquitetura. Use versões estáveis e compatíveis quando houver necessidade na etapa atual.
- As operações locais de Git necessárias ao desenvolvimento estão autorizadas, incluindo commits e criação de branches. Integre etapas aprovadas preservando o histórico.
- Faça alterações externas, como publicação, push, criação de serviços ou edição das referências de projeto, somente com autorização.

## Código e segurança

- Mantenha TypeScript estrito. Use nomes claros, tipos precisos e a menor abstração que atenda à necessidade.
- Respeite a estrutura do monólito modular. Reserve páginas e rotas para a composição da interface e mantenha a lógica de negócio no módulo correspondente.
- Valide entradas externas e permissões no servidor quando os fluxos forem implementados. O acesso a dados deve confirmar o vínculo do proprietário com o espaço ou a reserva.
- Proteja dados pessoais em páginas, respostas, testes e logs. Use dados fictícios nos exemplos.
- Mantenha segredos fora do repositório e de variáveis expostas ao navegador. Documente configurações com exemplos fictícios em `.env.example`.

## Validação e documentação

- Execute formatação, lint, checagem de tipos, testes e build antes de concluir uma etapa. Relate falhas e verificações pendentes com o motivo.
- Cubra comportamentos novos e regressões relevantes com testes no nível adequado. Para operações concorrentes, valide também o comportamento sob requisições simultâneas ao introduzir a persistência.
- Atualize os documentos diretamente afetados pela mudança. Distinga o que o código entrega das regras e tecnologias planejadas.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
