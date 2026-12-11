import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Label, Select } from '@/components/ui/form';
import { inputPrice, type CatalogFilters } from '../filters';
import type { CatalogFacets } from '../queries';

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function CatalogForm({
  facets,
  filters,
}: {
  facets: CatalogFacets;
  filters: CatalogFilters;
}) {
  const advanced = Boolean(
    filters.city ||
    filters.state ||
    filters.min !== undefined ||
    filters.max !== undefined ||
    filters.amenitySlugs.length,
  );
  return (
    <form
      action="/espacos"
      aria-label="Filtros do catálogo"
      className="mb-5 rounded-ui-panel border border-ui-border bg-ui-surface shadow-ui-panel"
    >
      {filters.view === 'mapa' && (
        <input type="hidden" name="vista" value="mapa" />
      )}
      <div className="grid grid-cols-2 items-end gap-2.5 p-3 sm:p-4 lg:grid-cols-[1.65fr_1fr_0.75fr_0.95fr_auto]">
        <div className="col-span-2 lg:col-span-1">
          <Field id="catalog-term" label="Nome ou localização">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-3 size-4 text-ui-muted"
              />
              <Input
                id="catalog-term"
                name="q"
                type="search"
                defaultValue={filters.term}
                placeholder="Ex.: chácara ou Campinas"
                maxLength={120}
                className="pl-9"
              />
            </div>
          </Field>
        </div>
        <Field id="catalog-type" label="Categoria">
          <Select
            id="catalog-type"
            name="categoria"
            defaultValue={filters.category ?? ''}
          >
            <option value="">Todas</option>
            {facets.categories.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="catalog-guests" label="Capacidade mínima">
          <Input
            id="catalog-guests"
            name="convidados"
            type="number"
            min={1}
            max={99999999}
            defaultValue={filters.guests}
            placeholder="Pessoas"
          />
        </Field>
        <Field id="catalog-order" label="Ordenar por">
          <Select id="catalog-order" name="ordem" defaultValue={filters.sort}>
            <option value="nome">Nome (A–Z)</option>
            <option value="menor-preco">Menor preço</option>
            <option value="maior-preco">Maior preço</option>
          </Select>
        </Field>
        <Button
          type="submit"
          size="sm"
          leadingIcon={<Search />}
          className="min-h-12"
        >
          Aplicar filtros
        </Button>
      </div>
      <details
        open={(advanced && filters.view !== 'mapa') || undefined}
        className="group border-t border-ui-border"
      >
        <summary className="ui-focus flex min-h-ui-target cursor-pointer list-none items-center gap-2 rounded-b-ui-panel bg-ui-subtle/60 px-4 py-2.5 text-sm font-semibold text-ui-primary hover:bg-ui-subtle group-open:rounded-none [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Mais
          filtros
          <ChevronDown
            className="ml-auto size-4 motion-safe:transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="grid gap-4 border-t border-ui-border p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.75fr_1fr_1fr]">
            <Field id="catalog-city" label="Cidade">
              <Input
                id="catalog-city"
                name="cidade"
                list="catalog-cities"
                defaultValue={filters.city}
                maxLength={100}
              />
              <datalist id="catalog-cities">
                {facets.cities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </Field>
            <Field id="catalog-state" label="Estado">
              <Select
                id="catalog-state"
                name="uf"
                defaultValue={filters.state ?? ''}
              >
                <option value="">Todos</option>
                {facets.states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="catalog-min" label="Diária mínima (R$)">
              <Input
                id="catalog-min"
                name="min"
                inputMode="decimal"
                maxLength={15}
                defaultValue={inputPrice(filters.min)}
                placeholder="0,00"
              />
            </Field>
            <Field id="catalog-max" label="Diária máxima (R$)">
              <Input
                id="catalog-max"
                name="max"
                inputMode="decimal"
                maxLength={15}
                defaultValue={inputPrice(filters.max)}
                placeholder="2.000,00"
              />
            </Field>
          </div>
          {facets.amenities.length > 0 && (
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold">Comodidades</legend>
              <div className="mt-2 grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-5">
                {facets.amenities.map(({ slug, name }) => (
                  <Label
                    key={slug}
                    className="flex min-h-ui-target items-center gap-2"
                  >
                    <Checkbox
                      name="comodidade"
                      value={slug}
                      defaultChecked={filters.amenitySlugs.includes(slug)}
                    />{' '}
                    {name}
                  </Label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="submit">Aplicar seleção</Button>
          </div>
        </div>
      </details>
    </form>
  );
}
