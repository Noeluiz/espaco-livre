'use client';

import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { photoPreviewWidths } from '../photo-sizes';

export function CatalogPhoto({
  picture,
  className = '',
  eager = false,
  contain = false,
  priority = false,
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 32px)',
}: {
  picture: { url: string; alt: string } | null;
  className?: string;
  eager?: boolean;
  contain?: boolean;
  priority?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState('');
  return (
    <div
      className={
        'relative grid min-w-0 place-items-center overflow-hidden ' +
        (contain && picture && failed !== picture.url
          ? 'bg-ui-fg '
          : 'bg-ui-subtle ') +
        className
      }
    >
      {picture && failed !== picture.url ? (
        // The gated photo route resizes on demand. The shared Next optimizer
        // could retain a response after its owner unpublishes the space.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={picture.url}
          srcSet={
            contain
              ? undefined
              : photoPreviewWidths
                  .map((width) => `${picture.url}?w=${width} ${width}w`)
                  .join(', ')
          }
          sizes={contain ? undefined : sizes}
          alt={picture.alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          className={
            'absolute inset-0 size-full ' +
            (contain ? 'object-contain' : 'object-cover')
          }
          onError={() => setFailed(picture.url)}
        />
      ) : (
        <span className="inline-flex items-center gap-2 px-4 text-sm text-ui-muted">
          <ImageOff className="size-5" aria-hidden="true" /> Foto indisponível
        </span>
      )}
    </div>
  );
}
