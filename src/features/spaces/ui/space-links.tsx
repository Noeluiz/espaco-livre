import Link from 'next/link';
import type { ComponentProps } from 'react';
import { classes } from '@/components/ui/classes';

export function SpaceLink({
  className,
  kind = 'outline',
  ...props
}: ComponentProps<typeof Link> & {
  kind?: 'primary' | 'outline' | 'text';
}) {
  const variants = {
    primary:
      'border-transparent bg-ui-primary text-ui-on-primary hover:bg-ui-primary-hover',
    outline:
      'border-ui-control bg-ui-surface text-ui-primary hover:bg-ui-subtle',
    text: 'border-transparent text-ui-primary hover:bg-ui-subtle',
  };
  return (
    <Link
      {...props}
      className={classes(
        'ui-focus inline-flex min-h-ui-target items-center justify-center gap-2 rounded-ui-control border px-3 text-sm font-semibold',
        variants[kind],
        className,
      )}
    />
  );
}
