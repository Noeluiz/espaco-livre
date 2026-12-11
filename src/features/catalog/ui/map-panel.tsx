'use client';

import type {
  Feature,
  FeatureCollection,
  Geometry,
  MultiLineString,
} from 'geojson';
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
    { marker: Marker; button: HTMLElement; leader: HTMLSpanElement }
  >;
  fit: () => void;
};
const baseTimeoutMs = 8_000;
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
  const ordered = [...markers.values()].sort(
    (a, b) =>
      Number(b.button.getAttribute('aria-pressed') === 'true') -
      Number(a.button.getAttribute('aria-pressed') === 'true'),
  );
  for (const { marker, button, leader } of ordered) {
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
  browse = false,
}: {
  points: MapPin[];
  selected: string | null;
  onSelect?: (slug: string) => void;
  browse?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<Runtime | null>(null);
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'fallback' | 'failed'
  >('loading');

  useEffect(() => {
    const target = host.current;
    if (!target) return;
    const element = target;
    const abort = new AbortController();
    let map: MapInstance | undefined;
    let started = false;
    let frame = 0;
    let detach = () => {};
    const visible = () => element.clientWidth > 0 && element.clientHeight > 0;
    const canRender = () =>
      !abort.signal.aborted && element.isConnected && visible();
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    function resize() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!canRender()) return;
        if (map) {
          map.invalidateSize({ pan: false });
          return;
        }
        if (started) return;
        started = true;
        void mount().catch(() => {
          if (!abort.signal.aborted) setStatus('failed');
        });
      });
    }

    async function mount() {
      const Leaflet = await import('leaflet');
      if (!canRender()) {
        started = false;
        return;
      }
      map = Leaflet.map(element, {
        center: [-22.9, -47.1],
        zoom: 6,
        minZoom: 3,
        maxZoom: 10,
        scrollWheelZoom: false,
        zoomControl: false,
        attributionControl: false,
        trackResize: false,
        // Leaflet's zoom-transition timeout can run after the map pane is removed.
        zoomAnimation: false,
        fadeAnimation: !reduceMotion,
        inertia: !reduceMotion,
      });
      const current = map;
      const markers: Runtime['markers'] = new Map();
      const bounds = Leaflet.latLngBounds([]);
      for (const point of points) {
        const position: [number, number] = [point.latitude, point.longitude];
        bounds.extend(position);
        const button = document.createElement(onSelect ? 'button' : 'span');
        button.className = 'catalog-pin-button';
        button.textContent =
          point.priceCents % 100
            ? formatSpacePrice(point.priceCents)
            : shortPrice.format(point.priceCents / 100);
        if (button instanceof HTMLButtonElement && onSelect) {
          button.type = 'button';
          button.setAttribute(
            'aria-label',
            'Selecionar ' +
              point.name +
              ', ' +
              formatSpacePrice(point.priceCents) +
              ' por diária',
          );
          button.setAttribute('aria-pressed', 'false');
          button.addEventListener('click', (event) => {
            event.stopPropagation();
            onSelect(point.slug);
          });
          button.addEventListener('focus', () => {
            if (canRender())
              current.panInside(position, {
                padding: [55, 52],
                animate: false,
              });
          });
        }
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
        markers.set(point.slug, { marker, button, leader });
      }
      const fit = () => {
        if (points.length > 1)
          current.fitBounds(bounds, {
            padding: browse ? [66, 61] : [45, 45],
            maxZoom: 8,
            animate: false,
          });
        else if (points.length === 1)
          current.setView([points[0].latitude, points[0].longitude], 8);
      };
      fit();
      const placeLabels = () => {
        if (canRender()) separateLabels(current, markers);
      };
      placeLabels();
      current.on('moveend', placeLabels);
      const labelCities = () => {
        if (canRender())
          element.classList.toggle(
            'catalog-map-show-cities',
            current.getZoom() >= 7,
          );
      };
      labelCities();
      current.on('zoomend', labelCities);
      detach = () => {
        current.off('moveend', placeLabels);
        current.off('zoomend', labelCities);
        element.classList.remove('catalog-map-show-cities');
      };
      runtime.current = { map: current, markers, fit };
      setStatus('ready');
      try {
        const response = await fetch('/maps/brasil.geojson', {
          signal: AbortSignal.any([
            abort.signal,
            AbortSignal.timeout(baseTimeoutMs),
          ]),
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
        return;
      }
      try {
        const response = await fetch('/maps/rodovias.geojson', {
          signal: AbortSignal.any([
            abort.signal,
            AbortSignal.timeout(baseTimeoutMs),
          ]),
        });
        if (!response.ok) return;
        const roads: Feature<MultiLineString> = await response.json();
        if (abort.signal.aborted) return;
        Leaflet.geoJSON(roads, {
          interactive: false,
          style: {
            className: 'catalog-map-roads',
            color: '#fffcf4',
            opacity: 0.92,
            weight: 1.6,
          },
        }).addTo(current);
      } catch {
        // A camada complementar pode faltar sem afetar o mapa regional.
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => {
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      runtime.current = null;
      detach();
      map?.remove();
    };
  }, [points, onSelect, browse]);

  useEffect(() => {
    const active = runtime.current;
    if (!active || !host.current?.clientWidth || !host.current.clientHeight)
      return;
    for (const [slug, { marker, button }] of active.markers) {
      const chosen = selected === slug;
      if (onSelect) button.setAttribute('aria-pressed', String(chosen));
      marker.setZIndexOffset(chosen ? 1000 : 0);
      if (chosen)
        active.map.panInside(marker.getLatLng(), {
          paddingTopLeft: [65, browse ? 150 : 62],
          paddingBottomRight: [65, 55],
          animate: false,
        });
    }
    separateLabels(active.map, active.markers);
  }, [selected, status, browse, onSelect]);

  return (
    <div className="relative isolate overflow-hidden rounded-ui-panel border border-ui-border bg-[#e1e9e5]">
      <div
        ref={host}
        role="region"
        aria-label="Mapa interativo de localização aproximada"
        className={
          'catalog-map-surface w-full ' +
          (browse
            ? 'h-[clamp(24rem,58svh,34rem)] lg:h-[clamp(22rem,calc(100dvh-6.5rem),58rem)]'
            : 'h-[20rem] sm:h-[26rem]')
        }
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
