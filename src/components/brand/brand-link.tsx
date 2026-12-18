import Image from 'next/image';
import Link from 'next/link';
import { classes } from '@/components/ui/classes';

export function BrandLink({
  className = 'inline-flex',
  label = 'EspaçoLivre',
  current,
  footer = false,
}: {
  className?: string;
  label?: string;
  current?: boolean;
  footer?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      className={classes(
        'ui-focus min-h-ui-target max-w-full items-center rounded-ui-control',
        className,
      )}
    >
      <picture>
        <source
          srcSet="/brand/espacolivre-300.webp 300w, /brand/espacolivre-540.webp 540w"
          sizes="(min-width: 640px) 196px, 150px"
        />
        <Image
          src="/brand/espacolivre-300.webp"
          width={300}
          height={100}
          alt="EspaçoLivre — Espaços para encontros e celebrações"
          className="h-auto w-37.5 sm:w-49"
          loading={footer ? 'lazy' : 'eager'}
          fetchPriority="low"
          unoptimized
        />
      </picture>
    </Link>
  );
}
