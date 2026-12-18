import { Container } from '@/components/ui/layout';
import { PublicFrame } from '@/features/catalog/ui/public-frame';
import { SpaceLink } from '@/features/spaces/ui/space-links';

export default function NotFound() {
  return (
    <PublicFrame>
      <main id="conteudo" tabIndex={-1}>
        <Container className="max-w-3xl py-18 sm:py-28">
          <h1 className="font-display text-4xl text-ui-nav sm:text-5xl">
            Página indisponível
          </h1>
          <p className="mt-3 mb-6 text-ui-muted">
            Confira o endereço ou continue pelo catálogo de espaços.
          </p>
          <SpaceLink href="/espacos">Explorar espaços</SpaceLink>
        </Container>
      </main>
    </PublicFrame>
  );
}
