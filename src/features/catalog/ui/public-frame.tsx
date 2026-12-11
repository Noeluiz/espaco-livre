import { Building2, Menu, MoveUpRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Container } from '@/components/ui/layout';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import '@fontsource-variable/inter/wght.css';

export function PublicFrame({
  children,
  home = false,
}: {
  children: ReactNode;
  home?: boolean;
}) {
  return (
    <div className="min-h-svh bg-ui-canvas font-ui text-ui-fg">
      <a
        href="#conteudo"
        className="ui-focus sr-only z-50 bg-ui-surface p-3 focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>
      <header className="border-b border-ui-border bg-ui-surface">
        <Container className="flex min-h-18 max-w-[90rem] items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="EspaçoLivre, início"
            aria-current={home ? 'page' : undefined}
            className="ui-focus flex min-h-ui-target items-center gap-2.5 rounded-ui-control text-[1.1rem] font-extrabold tracking-tight text-ui-primary"
          >
            <span className="grid size-8 place-items-center rounded-[10px] bg-ui-primary text-white">
              <Building2 className="size-4" aria-hidden="true" />
            </span>{' '}
            EspaçoLivre
          </Link>
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-7 md:flex"
          >
            <Link
              className="ui-focus rounded-sm py-2 text-sm font-semibold hover:text-ui-primary"
              href="/espacos"
            >
              Explorar espaços
            </Link>
            <Link
              className="ui-focus rounded-sm py-2 text-sm font-medium text-ui-muted hover:text-ui-primary"
              href="/#como-funciona"
            >
              Como funciona
            </Link>
          </nav>
          <div className="hidden md:block">
            <SpaceLink
              href="/admin"
              kind={home ? 'primary' : 'outline'}
              className="px-4"
            >
              {home ? 'Anunciar espaço' : 'Área do proprietário'}{' '}
              <MoveUpRight className="size-3.5" aria-hidden="true" />
            </SpaceLink>
          </div>
          <details className="relative md:hidden">
            <summary className="ui-focus flex min-h-ui-target cursor-pointer list-none items-center gap-2 rounded-ui-control border border-ui-border px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <Menu className="size-4" aria-hidden="true" /> Menu
            </summary>
            <nav
              aria-label="Navegação móvel"
              className="absolute right-0 z-30 mt-2 grid w-54 rounded-ui-panel border border-ui-border bg-ui-surface p-2 shadow-ui-overlay"
            >
              <SpaceLink href="/espacos" kind="text" className="justify-start">
                Explorar espaços
              </SpaceLink>
              <SpaceLink
                href="/#como-funciona"
                kind="text"
                className="justify-start"
              >
                Como funciona
              </SpaceLink>
              <SpaceLink href="/admin" kind="text" className="justify-start">
                Área do proprietário
              </SpaceLink>
            </nav>
          </details>
        </Container>
      </header>
      {children}
      <footer className="border-t border-white/15 bg-ui-nav text-ui-on-primary [--ds-focus:var(--ds-accent)]">
        <Container className="flex max-w-[90rem] flex-wrap items-start justify-between gap-5 py-9 sm:py-12">
          <div>
            <Link
              href="/"
              className="ui-focus rounded-sm font-extrabold text-ui-on-primary"
            >
              EspaçoLivre
            </Link>
            <p className="mt-1 text-sm text-ui-on-primary-muted">
              Espaços para encontros e celebrações.
            </p>
          </div>
          <nav
            aria-label="Rodapé"
            className="flex flex-wrap items-center gap-x-5 text-sm"
          >
            <Link className="ui-focus rounded-sm py-2 hover:underline" href="/">
              Início
            </Link>
            <Link
              className="ui-focus rounded-sm py-2 hover:underline"
              href="/espacos"
            >
              Explorar espaços
            </Link>
            <Link
              className="ui-focus rounded-sm py-2 hover:underline"
              href="/#como-funciona"
            >
              Como funciona
            </Link>
            <Link
              className="ui-focus rounded-sm py-2 hover:underline"
              href="/admin"
            >
              Área do proprietário
            </Link>
          </nav>
        </Container>
      </footer>
    </div>
  );
}
