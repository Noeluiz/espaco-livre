import type { ComponentPropsWithoutRef } from 'react';
import { LoaderCircle } from 'lucide-react';
import { classes } from './classes';

const sizes = { sm: 'size-4', md: 'size-5', lg: 'size-7' };

export function Spinner({
  label,
  size = 'md',
  className,
}: {
  label?: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const icon = (
    <LoaderCircle
      aria-hidden="true"
      className={classes(
        'shrink-0 motion-safe:animate-spin',
        sizes[size],
        className,
      )}
    />
  );

  if (!label) return icon;

  return (
    <span role="status" className="inline-flex items-center">
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Skeleton({
  className,
  ...props
}: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...props}
      aria-hidden="true"
      className={classes(
        'h-4 rounded-ui-control bg-ui-hover motion-safe:animate-pulse',
        className,
      )}
    />
  );
}
