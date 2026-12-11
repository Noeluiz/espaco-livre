import { Building2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Avatar } from '@/components/ui/avatar';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { Card, PageHeader } from '@/components/ui/layout';
import { getOwner, ownerAuthContext } from '@/server/auth';
import { listOwnerSpaces } from '@/server/auth/owners';
import { AdminFrame } from './admin-frame';

export const metadata: Metadata = {
  title: 'Painel do proprietário · EspaçoLivre',
  robots: { index: false, follow: false },
};

export default async function OwnerPage() {
  const owner = await getOwner();
  if (!owner) redirect('/login');
  const spaces = await listOwnerSpaces(ownerAuthContext().db, owner);

  return (
    <AdminFrame section="overview">
      <PageHeader
        title="Painel do proprietário"
        description="Consulte sua conta e os espaços vinculados a ela."
      />
      <Card as="article" className="mt-6 flex flex-wrap items-center gap-4">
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
                  <Link
                    href={`/admin/espacos/${space.id}`}
                    className="ui-focus inline-flex items-center gap-2 rounded-ui-control font-medium hover:underline"
                  >
                    <Building2
                      aria-hidden="true"
                      className="size-4 text-ui-primary"
                    />
                    {space.name}
                  </Link>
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
    </AdminFrame>
  );
}
