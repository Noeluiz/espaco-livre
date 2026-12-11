import { Building2, LayoutDashboard } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Avatar } from '@/components/ui/avatar';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { Card, Container, PageHeader } from '@/components/ui/layout';
import { getOwner, ownerAuthContext } from '@/server/auth';
import { listOwnerSpaces } from '@/server/auth/owners';
import { LogoutButton } from './logout-button';

export const metadata: Metadata = {
  title: 'Painel do proprietário · EspaçoLivre',
  robots: { index: false, follow: false },
};

export default async function OwnerPage() {
  const owner = await getOwner();
  if (!owner) redirect('/login');
  const spaces = await listOwnerSpaces(ownerAuthContext().db, owner);

  return (
    <>
      <header className="border-b border-ui-border bg-ui-surface">
        <Container className="flex min-h-17 items-center justify-between gap-3 py-2">
          <Link
            href="/"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2.5 rounded-ui-control font-bold text-ui-primary"
          >
            <Building2 aria-hidden="true" className="size-5" />
            EspaçoLivre
          </Link>
          <LogoutButton />
        </Container>
      </header>
      <div className="mx-auto grid min-h-[calc(100svh-4.25rem)] max-w-[100rem] content-start lg:grid-cols-[14rem_minmax(0,1fr)] lg:content-stretch">
        <aside className="bg-ui-primary px-4 py-3 text-ui-on-primary lg:px-5 lg:py-8">
          <nav
            aria-label="Painel do proprietário"
            className="flex flex-wrap gap-1 lg:grid"
          >
            <Link
              href="/admin"
              aria-current="page"
              className="flex min-h-ui-target items-center gap-2.5 rounded-ui-control bg-white/12 px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-3"
            >
              <LayoutDashboard aria-hidden="true" className="size-4" /> Visão
              geral
            </Link>
            <a
              href="#seus-espacos"
              className="flex min-h-ui-target items-center gap-2.5 rounded-ui-control px-3 text-sm text-ui-on-primary-muted hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-3"
            >
              <Building2 aria-hidden="true" className="size-4" /> Seus espaços
            </a>
          </nav>
        </aside>
        <main className="min-w-0 pb-12">
          <Container className="pt-7 sm:pt-10">
            <PageHeader
              title="Painel do proprietário"
              description="Consulte sua conta e os espaços vinculados a ela."
            />
            <Card
              as="article"
              className="mt-6 flex flex-wrap items-center gap-4"
            >
              <Avatar decorative name={owner.name} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{owner.name}</p>
                <p className="break-all text-sm text-ui-muted">{owner.email}</p>
              </div>
              <Badge tone="success" dot>
                Sessão ativa
              </Badge>
            </Card>
            <section
              id="seus-espacos"
              aria-labelledby="owner-spaces-title"
              className="mt-8 scroll-mt-5"
            >
              <h2
                id="owner-spaces-title"
                className="mb-3 text-ui-heading font-bold tracking-ui-heading"
              >
                Seus espaços
              </h2>
              {spaces.length ? (
                <ul className="grid gap-3">
                  {spaces.map((space) => (
                    <li key={space.id}>
                      <Card className="flex flex-wrap items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 font-medium">
                          <Building2
                            aria-hidden="true"
                            className="size-4 text-ui-primary"
                          />
                          {space.name}
                        </span>
                        <Badge tone={space.isActive ? 'success' : 'neutral'}>
                          {space.isActive ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Card>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="Nenhum espaço vinculado"
                  description="Os espaços associados à sua conta aparecerão aqui."
                  icon={<Building2 />}
                />
              )}
            </section>
          </Container>
        </main>
      </div>
    </>
  );
}
