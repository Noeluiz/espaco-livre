'use client';

import type { FeatureCollection, Geometry } from 'geojson';
import type { Map as MapInstance, Marker } from 'leaflet';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { IconButton } from '@/components/ui/button';
import { Spinner } from '@/components/ui/loading';
import { formatSpacePrice } from '@/features/spaces/schema';
import 'leaflet/dist/leaflet.css';
import './map.css';

export type MapPin = {
  slug: string;
  name: string;
  priceCents: number;
  latitude: number;
  longitude: number;
};
type Area = { name: string; uf?: string };
type Runtime = {
  map: MapInstance;
  markers: Map<
    string,
    { marker: Marker; button: HTMLButtonElement; leader: HTMLSpanElement }
  >;
  fit: () => void;
};
const shortPrice = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

function separateLabels(map: MapInstance, markers: Runtime['markers']) {
  const viewport = map.getSize();
  const occupied: { x: number; y: number; half: number }[] = [];
  const offsets = [
    [0, 0],
    [0, -42],
    [0, 42],
    [0, -84],
    [0, 84],
    [85, 0],
    [-85, 0],
    [85, -42],
    [-85, -42],
    [85, 42],
    [-85, 42],
  ];
  for (const { marker, button, leader } of markers.values()) {
    const anchor = map.latLngToContainerPoint(marker.getLatLng());
    const half = button.offsetWidth / 2 + 3;
    const [dx, dy] =
      offsets.find(([x, y]) => {
        const at = { x: anchor.x + x, y: anchor.y + y };
        return (
          at.x > half &&
          at.x < viewport.x - half &&
          at.y > 20 &&
          at.y < viewport.y - 22 &&
          (at.x - half > 62 || at.y > 160) &&
          !occupied.some(
            (slot) =>
              Math.abs(slot.x - at.x) < slot.half + half &&
              Math.abs(slot.y - at.y) < 38,
          )
        );
      }) ?? offsets[0];
    occupied.push({ x: anchor.x + dx, y: anchor.y + dy, half });
    button.style.translate = dx + 'px ' + dy + 'px';
    leader.style.width = Math.hypot(dx, dy) + 'px';
    leader.style.rotate = Math.atan2(dy, dx) + 'rad';
  }
}

export default function MapPanel({
  points,
  selected,
  onSelect,
}: {
  points: MapPin[];
  selected: string | null;
  onSelect: (slug: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<Runtime | null>(null);
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'fallback' | 'failed'
  >('loading');

  useEffect(() => {
    const abort = new AbortController();
    let map: MapInstance | undefined;
    let observer: ResizeObserver | undefined;
    async function mount() {
      const Leaflet = await import('leaflet');
      if (abort.signal.aborted || !host.current) return;
      map = Leaflet.map(host.current, {
        center: [-22.9, -47.1],
        zoom: 6,
        minZoom: 3,
        maxZoom: 10,
        scrollWheelZoom: false,
        zoomControl: false,
        attributionControl: false,
      });
      const current = map;
      const markers: Runtime['markers'] = new Map();
      const bounds = Leaflet.latLngBounds([]);
      for (const point of points) {
        const position: [number, number] = [point.latitude, point.longitude];
        bounds.extend(position);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'catalog-pin-button';
        button.textContent =
          point.priceCents % 100
            ? formatSpacePrice(point.priceCents)
            : shortPrice.format(point.priceCents / 100);
        button.setAttribute(
          'aria-label',
          'Selecionar ' +
            point.name +
            ', ' +
            formatSpacePrice(point.priceCents) +
            ' por diária',
        );
        button.setAttribute('aria-pressed', 'false');
        const content = document.createElement('span');
        content.className = 'catalog-pin-content';
        const leader = document.createElement('span');
        leader.className = 'catalog-pin-leader';
        leader.setAttribute('aria-hidden', 'true');
        content.append(leader, button);
        const icon = Leaflet.divIcon({
          className: 'catalog-price-marker',
          html: content,
          iconSize: [80, 36],
          iconAnchor: [40, 18],
        });
        const marker = Leaflet.marker(position, {
          icon,
          keyboard: false,
        }).addTo(current);
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          onSelect(point.slug);
        });
        markers.set(point.slug, { marker, button, leader });
      }
      const fit = () => {
        if (points.length > 1)
          current.fitBounds(bounds, {
            padding: [45, 45],
            maxZoom: 8,
            animate: false,
          });
        else if (points.length === 1)
          current.setView([points[0].latitude, points[0].longitude], 8);
      };
      fit();
      separateLabels(current, markers);
      current.on('moveend', () => separateLabels(current, markers));
      const labelCities = () =>
        host.current?.classList.toggle(
          'catalog-map-show-cities',
          current.getZoom() >= 7,
        );
      labelCities();
      current.on('zoomend', labelCities);
      runtime.current = { map: current, markers, fit };
      observer = new ResizeObserver(() =>
        current.invalidateSize({ pan: false, debounceMoveend: true }),
      );
      observer.observe(host.current);
      setStatus('ready');
      try {
        const response = await fetch('/maps/brasil.geojson', {
          signal: abort.signal,
        });
        if (!response.ok) throw new Error('Base indisponível');
        const areas: FeatureCollection<Geometry, Area> = await response.json();
        if (abort.signal.aborted) return;
        Leaflet.geoJSON(areas, {
          interactive: false,
          pointToLayer: (_, position) =>
            Leaflet.circleMarker(position, {
              radius: 2,
              weight: 0,
              fillColor: '#567768',
              fillOpacity: 0.65,
              interactive: false,
              className: 'catalog-map-city-dot',
            }),
          style: (feature) => ({
            color: '#9ab3a7',
            weight: 1.2,
            fillOpacity: 0.85,
            fillColor: ['SP', 'RJ', 'MG', 'PR'].includes(
              feature?.properties.uf ?? '',
            )
              ? '#dceadc'
              : '#edf1e5',
          }),
          onEachFeature: (feature, layer) => {
            const label = document.createElement('span');
            const city = feature.geometry.type === 'Point';
            label.textContent = city
              ? feature.properties.name
              : (feature.properties.uf ?? '');
            layer.bindTooltip(label, {
              permanent: true,
              direction: city ? 'top' : 'center',
              className: city
                ? 'catalog-map-label catalog-map-city'
                : 'catalog-map-label',
              opacity: 0.9,
            });
          },
        }).addTo(current);
      } catch {
        if (!abort.signal.aborted) setStatus('fallback');
      }
    }
    void mount().catch(() => {
      if (!abort.signal.aborted) setStatus('failed');
    });
    return () => {
      abort.abort();
      observer?.disconnect();
      map?.remove();
      runtime.current = null;
    };
  }, [points, onSelect]);

  useEffect(() => {
    const active = runtime.current;
    if (!active) return;
    for (const [slug, { marker, button }] of active.markers) {
      const chosen = selected === slug;
      button.setAttribute('aria-pressed', String(chosen));
      marker.setZIndexOffset(chosen ? 1000 : 0);
      if (chosen)
        active.map.panInside(marker.getLatLng(), {
          padding: [65, 55],
          animate: false,
        });
    }
  }, [selected, status]);

  return (
    <div className="relative isolate overflow-hidden rounded-ui-panel border border-ui-border bg-[#e0ecea]">
      <div
        ref={host}
        role="region"
        aria-label="Mapa interativo de localização aproximada"
        className="catalog-map-surface h-[22rem] w-full sm:h-[31rem]"
      />
      {status === 'loading' && (
        <div className="absolute inset-0 z-[800] grid place-items-center bg-ui-subtle">
          <Spinner label="Carregando mapa" />
        </div>
      )}
      {status === 'failed' && (
        <div
          className="absolute inset-0 z-[800] grid place-items-center bg-ui-subtle p-8 text-center"
          role="status"
        >
          Mapa indisponível. A lista de espaços continua disponível.
        </div>
      )}
      {(status === 'ready' || status === 'fallback') && (
        <div className="absolute top-3 left-3 z-[700] grid overflow-hidden rounded-ui-control border border-ui-border bg-ui-surface shadow-ui-panel">
          <IconButton
            size="sm"
            label="Aproximar mapa"
            icon={<Plus />}
            onClick={() => runtime.current?.map.zoomIn()}
          />
          <IconButton
            size="sm"
            label="Afastar mapa"
            icon={<Minus />}
            onClick={() => runtime.current?.map.zoomOut()}
          />
          <IconButton
            size="sm"
            label="Reenquadrar marcadores"
            icon={<LocateFixed />}
            onClick={() => runtime.current?.fit()}
          />
        </div>
      )}
      {status === 'fallback' && (
        <p
          role="status"
          className="absolute right-2 bottom-8 left-2 z-[700] rounded-ui-control bg-ui-surface px-2 py-1.5 text-center text-xs text-ui-muted"
        >
          Base cartográfica indisponível. Os marcadores e a lista continuam
          disponíveis.
        </p>
      )}
      <span className="absolute right-2 bottom-2 z-[700] rounded-sm bg-ui-surface px-1.5 py-1 text-[0.65rem] text-ui-muted">
        Cartografia Natural Earth
      </span>
    </div>
  );
}
