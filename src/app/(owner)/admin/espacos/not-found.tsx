import { Building2 } from 'lucide-react';
import { EmptyState } from '@/components/ui/feedback';
import { spaceListPath } from '@/features/spaces/schema';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { AdminFrame } from '../admin-frame';

export default function SpaceNotFound() {
  return (
    <AdminFrame section="spaces">
      <h1 className="mb-5 text-ui-heading font-bold">Espaço indisponível</h1>
      <EmptyState
        icon={<Building2 />}
        title="Espaço não encontrado"
        description="Confira o endereço ou volte para a lista dos seus espaços."
        action={
          <SpaceLink href={spaceListPath}>Voltar para meus espaços</SpaceLink>
        }
      />
    </AdminFrame>
  );
}
