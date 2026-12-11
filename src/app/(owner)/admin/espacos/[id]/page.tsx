import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/layout';
import { getManagedSpace, listAmenities } from '@/features/spaces/management';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import {
  spaceId,
  spaceImageUrl,
  spaceListPath,
} from '@/features/spaces/schema';
import { canShowSpaceImage } from '@/features/spaces/storage';
import { publicPoint } from '@/features/spaces/map-location';
import { SpaceForm } from '@/features/spaces/ui/space-form';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { ownerAuthContext } from '@/server/auth';
import { AdminFrame } from '../../admin-frame';

export const metadata: Metadata = {
  title: 'Editar espaço · EspaçoLivre',
  robots: { index: false, follow: false },
};
const price = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

export default async function EditSpacePage({
  params,
}: PageProps<'/admin/espacos/[id]'>) {
  const owner = await requireSpaceOwner();
  const { id } = await params;
  if (!spaceId.safeParse(id).success) notFound();
  const { db } = ownerAuthContext();
  const space = await getManagedSpace(db, owner, id);
  if (!space) notFound();
  const amenities = await listAmenities(db);
  const point = publicPoint(space.publicLatitude, space.publicLongitude);

  return (
    <AdminFrame section="spaces">
      <SpaceLink href={spaceListPath} kind="text" className="mb-3 -ml-3">
        <ArrowLeft aria-hidden="true" className="size-4" /> Meus espaços
      </SpaceLink>
      <PageHeader title="Editar espaço" description={space.name} />
      <SpaceForm
        amenities={amenities}
        initial={{
          mapLocation: point
            ? {
                enabled: true,
                latitude: String(point.latitude).replace('.', ','),
                longitude: String(point.longitude).replace('.', ','),
              }
            : undefined,
          id,
          revision: space.revision,
          values: {
            name: space.name,
            description: space.description,
            category: space.category ?? '',
            address: space.address ?? '',
            city: space.city ?? '',
            state: space.state ?? '',
            capacity: String(space.capacity),
            price: price.format(space.priceCents / 100),
            usageRules: space.usageRules ?? '',
            isActive: space.isActive,
            amenityIds: space.amenityIds,
          },
          images: space.images.map((image) => ({
            id: image.id,
            altText: image.altText,
            preview: canShowSpaceImage(image.reference)
              ? spaceImageUrl(id, image.id)
              : undefined,
          })),
        }}
      />
    </AdminFrame>
  );
}
