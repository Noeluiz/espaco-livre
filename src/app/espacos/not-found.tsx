import { Search } from 'lucide-react';
import { EmptyState } from '@/components/ui/feedback';
import { Container } from '@/components/ui/layout';
import { SpaceLink } from '@/features/spaces/ui/space-links';

export default function SpaceUnavailable() {
  return (
    <main id="conteudo" tabIndex={-1}>
      <Container className="min-h-[65vh] py-14">
        <h1 className="mb-6 font-display text-4xl tracking-tight">
          Espaço indisponível
        </h1>
        <EmptyState
          icon={<Search />}
          title="Espaço não encontrado"
          description="Confira o endereço ou explore os espaços do catálogo."
          action={
            <SpaceLink href="/espacos" kind="primary">
              Voltar ao catálogo
            </SpaceLink>
          }
        />
      </Container>
    </main>
  );
}
