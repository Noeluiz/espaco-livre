'use client';

import { Map } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { PublicCard } from '../queries';
import MapPanel from './map-panel';

export function DetailLocation({
  space,
}: {
  space: Pick<PublicCard, 'point' | 'slug' | 'name' | 'priceCents'>;
}) {
  const [shown, setShown] = useState(false);
  const { point, slug, name, priceCents } = space;
  const points = useMemo(
    () => (point ? [{ ...point, slug, name, priceCents }] : []),
    [point, slug, name, priceCents],
  );
  if (!space.point) return null;
  return (
    <section
      aria-labelledby="detail-area-title"
      className="border-t border-ui-border pt-6"
    >
      <h2 id="detail-area-title" className="text-xl font-bold tracking-tight">
        Localização aproximada
      </h2>
      <p className="mt-2 mb-4 text-sm leading-6 text-ui-muted">
        O marcador indica a região do espaço.
      </p>
      <Button
        variant="outline"
        size="sm"
        leadingIcon={<Map />}
        aria-expanded={shown}
        aria-controls="detail-map"
        onClick={() => setShown(!shown)}
      >
        {shown ? 'Ocultar mapa' : 'Mostrar mapa'}
      </Button>
      <div id="detail-map" className="mt-3">
        {shown && <MapPanel points={points} selected={null} />}
      </div>
    </section>
  );
}
