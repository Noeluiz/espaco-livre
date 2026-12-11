import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/layout';
import { listAmenities } from '@/features/spaces/management';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import { spaceListPath } from '@/features/spaces/schema';
import { SpaceForm } from '@/features/spaces/ui/space-form';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { ownerAuthContext } from '@/server/auth';
import { AdminFrame } from '../../admin-frame';

export const metadata: Metadata = {
  title: 'Cadastrar espaço · EspaçoLivre',
  robots: { index: false, follow: false },
};

export default async function NewSpacePage() {
  await requireSpaceOwner();
  const amenities = await listAmenities(ownerAuthContext().db);
  return (
    <AdminFrame section="spaces">
      <SpaceLink href={spaceListPath} kind="text" className="mb-3 -ml-3">
        <ArrowLeft aria-hidden="true" className="size-4" /> Meus espaços
      </SpaceLink>
      <PageHeader
        title="Cadastrar espaço"
        description="Preencha os dados do local e defina a visibilidade."
      />
      <SpaceForm amenities={amenities} />
    </AdminFrame>
  );
}
