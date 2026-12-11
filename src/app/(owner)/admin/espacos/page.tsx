import { Building2, MapPin, Pencil, Plus, Search } from 'lucide-react';
import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import { Alert, Badge, EmptyState } from '@/components/ui/feedback';
import { Input, Label, Select } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/layout';
import { listManagedSpaces } from '@/features/spaces/management';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import {
  formatSpacePrice,
  spaceFilters,
  spaceImageUrl,
  spaceListPath,
} from '@/features/spaces/schema';
import { canShowSpaceImage } from '@/features/spaces/storage';
import { SpaceCover } from '@/features/spaces/ui/cover';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { SpacePagination } from '@/features/spaces/ui/space-pagination';
import { ownerAuthContext } from '@/server/auth';
import { AdminFrame } from '../admin-frame';

export const metadata: Metadata = {
  title: 'Meus espaços · EspaçoLivre',
  robots: { index: false, follow: false },
};
const columns =
  'md:grid md:grid-cols-[minmax(0,2.4fr)_minmax(5.25rem,0.7fr)_minmax(5.5rem,0.85fr)_minmax(4.75rem,0.65fr)_5.5rem] md:items-center md:gap-4';

export default async function SpacesPage({
  searchParams,
}: PageProps<'/admin/espacos'>) {
  const owner = await requireSpaceOwner();
  const query = await searchParams;
  const filters = spaceFilters(query);
  const { rows, total, page, totalPages } = await listManagedSpaces(
    ownerAuthContext().db,
    owner,
    filters,
  );
  const filtered = Boolean(filters.search || filters.status !== 'todos');
  const create = (
    <SpaceLink
      href={spaceListPath + '/novo'}
      kind="primary"
      className="min-h-12 px-4"
    >
      <Plus aria-hidden="true" className="size-4" /> Cadastrar espaço
    </SpaceLink>
  );

  return (
    <AdminFrame section="spaces">
      <PageHeader
        title="Meus espaços"
        description="Cadastre seus locais, organize as fotos e controle a visibilidade de cada espaço."
        actions={total || filtered ? create : undefined}
      />
      {query.salvo === 'cadastro' && (
        <Alert
          tone="success"
          title="Espaço cadastrado"
          announce
          className="mt-5"
        />
      )}
      {query.salvo === 'edicao' && (
        <Alert
          tone="success"
          title="Alterações salvas"
          announce
          className="mt-5"
        />
      )}

      <section
        aria-label="Lista de espaços"
        className="mt-7 overflow-hidden rounded-ui-panel border border-ui-border bg-ui-surface shadow-ui-panel"
      >
        <form
          key={filters.search + ':' + filters.status}
          action={spaceListPath}
          className="grid gap-3 border-b border-ui-border p-4 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,12rem)_auto] sm:items-end sm:p-5"
        >
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="space-search">Busca por nome</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-3 size-4 text-ui-muted"
              />
              <Input
                id="space-search"
                name="q"
                type="search"
                placeholder="Buscar espaço"
                defaultValue={filters.search}
                maxLength={120}
                className="pl-9"
              />
            </div>
          </div>
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="space-filter">Status</Label>
            <Select
              id="space-filter"
              name="status"
              defaultValue={filters.status}
            >
              <option value="todos">Todos os status</option>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
            </Select>
          </div>
          <Button type="submit" variant="secondary" leadingIcon={<Search />}>
            Filtrar
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
          <p className="text-sm font-medium text-ui-muted" role="status">
            {total === 1
              ? '1 espaço encontrado'
              : total + ' espaços encontrados'}
          </p>
          {filtered && rows.length > 0 && (
            <SpaceLink href={spaceListPath} kind="text">
              Limpar filtros
            </SpaceLink>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="px-4 pb-5 sm:px-5">
            <EmptyState
              icon={filtered ? <Search /> : <Building2 />}
              title={
                filtered
                  ? 'Nenhum espaço encontrado'
                  : 'Cadastre seu primeiro espaço'
              }
              description={
                filtered
                  ? 'Tente outro nome ou escolha um status diferente.'
                  : 'Reúna os dados, as comodidades e as fotos do local em um só lugar.'
              }
              action={
                filtered ? (
                  <SpaceLink href={spaceListPath} kind="outline">
                    Limpar filtros
                  </SpaceLink>
                ) : (
                  create
                )
              }
            />
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              className={
                'hidden bg-ui-subtle px-5 py-3 text-xs font-semibold text-ui-muted ' +
                columns
              }
            >
              <span>Espaço</span>
              <span>Capacidade</span>
              <span>Diária</span>
              <span>Status</span>
              <span className="text-center">Ações</span>
            </div>
            <ul className="divide-y divide-ui-border">
              {rows.map((space) => (
                <li
                  key={space.id}
                  className={
                    'grid grid-cols-2 gap-x-4 gap-y-3 border-ui-border px-4 py-4 even:bg-ui-canvas/60 sm:px-5 md:py-3 ' +
                    columns
                  }
                >
                  <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                    <SpaceCover
                      className="h-16 w-[5.25rem] sm:h-17 sm:w-[5.5rem]"
                      alt={space.imageAlt ?? ''}
                      url={
                        space.imageId &&
                        space.imageRef &&
                        canShowSpaceImage(space.imageRef)
                          ? spaceImageUrl(space.id, space.imageId)
                          : undefined
                      }
                    />
                    <div className="min-w-0">
                      <h2 className="leading-tight font-semibold break-words">
                        {space.name}
                      </h2>
                      <p className="mt-1 flex items-start gap-1 text-xs leading-4 text-ui-muted">
                        <MapPin
                          aria-hidden="true"
                          className="mt-px size-3 shrink-0"
                        />
                        <span className="break-words">
                          {space.city && space.state
                            ? space.city + ', ' + space.state
                            : 'Localização não informada'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-ui-muted">
                    <span className="mb-0.5 block text-xs text-ui-muted md:sr-only">
                      Capacidade{' '}
                    </span>
                    {space.capacity} pessoas
                  </p>
                  <p className="text-sm font-semibold tabular-nums">
                    <span className="mb-0.5 block text-xs font-normal text-ui-muted md:sr-only">
                      Diária{' '}
                    </span>
                    {formatSpacePrice(space.priceCents)}
                  </p>
                  <p>
                    <Badge tone={space.isActive ? 'success' : 'neutral'} dot>
                      {space.isActive ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </p>
                  <SpaceLink
                    href={spaceListPath + '/' + space.id}
                    kind="outline"
                    aria-label={'Editar ' + space.name}
                    className="justify-self-end md:w-full"
                  >
                    <Pencil aria-hidden="true" className="size-3.5" /> Editar
                  </SpaceLink>
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-ui-border px-4 py-3 sm:px-5">
                <p className="text-sm text-ui-muted">
                  Página {page} de {totalPages}
                </p>
                <SpacePagination
                  filters={{ ...filters, page }}
                  totalPages={totalPages}
                />
              </footer>
            )}
          </>
        )}
      </section>
    </AdminFrame>
  );
}
