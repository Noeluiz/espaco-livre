'use client';

import Image from 'next/image';
import { useState } from 'react';
import { classes } from './classes';

const sizes = { sm: 32, md: 40, lg: 56 };
const sizeClasses = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-base',
};

function AvatarImage({ src, dimension }: { src: string; dimension: number }) {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return (
    <Image
      src={src}
      alt=""
      width={dimension}
      height={dimension}
      unoptimized
      onError={() => setFailed(true)}
      className="absolute inset-0 size-full rounded-full object-cover"
    />
  );
}

export function Avatar({
  name,
  src,
  size = 'md',
  decorative = false,
  className,
}: {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  decorative?: boolean;
  className?: string;
}) {
  const parts = name.trim().split(/\s+/u);
  const initials = parts.map((part) => [...part][0]).filter(Boolean);
  const fallback =
    initials.length > 1
      ? [initials[0], initials.at(-1)].join('')
      : (initials[0] ?? '?');

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={classes(
        'relative inline-flex shrink-0 items-center justify-center rounded-full bg-ui-selected font-semibold text-ui-primary',
        sizeClasses[size],
        className,
      )}
    >
      <span aria-hidden="true">{fallback.toLocaleUpperCase('pt-BR')}</span>
      {src && <AvatarImage key={src} src={src} dimension={sizes[size]} />}
    </span>
  );
}
