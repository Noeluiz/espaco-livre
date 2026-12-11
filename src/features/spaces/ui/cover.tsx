'use client';

import { ImageOff } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

export function SpaceCover({
  url,
  alt,
  className,
}: {
  url?: string;
  alt: string;
  className: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  return (
    <div
      className={
        'relative grid shrink-0 place-items-center overflow-hidden rounded-ui-control bg-ui-subtle text-ui-muted ' +
        className
      }
    >
      {url && url !== failedUrl ? (
        <Image
          src={url}
          alt={alt}
          unoptimized
          fill
          className="object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <ImageOff
          className="size-5"
          role="img"
          aria-label="Sem imagem disponível"
        />
      )}
    </div>
  );
}
