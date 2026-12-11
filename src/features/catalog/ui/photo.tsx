'use client';

import { ImageOff } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

export function CatalogPhoto({
  picture,
  className = '',
  eager = false,
  contain = false,
}: {
  picture: { url: string; alt: string } | null;
  className?: string;
  eager?: boolean;
  contain?: boolean;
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
        <Image
          src={picture.url}
          alt={picture.alt}
          fill
          unoptimized
          loading={eager ? 'eager' : 'lazy'}
          className={contain ? 'object-contain' : 'object-cover'}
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
