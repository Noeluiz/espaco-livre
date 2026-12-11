'use client';

import { Map } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ApproximateMap } from './map-results';
import type { PublicCard } from '../queries';

export function DetailLocation({
  space,
}: {
  space: Pick<PublicCard, 'point' | 'slug' | 'name' | 'priceCents'>;
}) {
  const [shown, setShown] = useState(false);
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
        {shown && <ApproximateMap space={space} />}
      </div>
    </section>
  );
}
