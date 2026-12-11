'use client';

import * as Primitive from '@radix-ui/react-dropdown-menu';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { classes } from './classes';

type DropdownMenuProps = Pick<
  ComponentProps<typeof Primitive.Root>,
  'open' | 'defaultOpen' | 'onOpenChange'
> & {
  trigger: ReactElement;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
};

export function DropdownMenu({
  trigger,
  children,
  align = 'start',
  ...props
}: DropdownMenuProps) {
  return (
    <Primitive.Root {...props}>
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className="z-50 min-w-48 max-w-[calc(100vw-1.5rem)] rounded-ui-panel border border-ui-border bg-ui-surface p-1.5 font-ui text-ui-fg shadow-ui-overlay"
        >
          {children}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

export function DropdownMenuItem({
  className,
  tone = 'default',
  ...props
}: ComponentProps<typeof Primitive.Item> & { tone?: 'default' | 'danger' }) {
  return (
    <Primitive.Item
      {...props}
      className={classes(
        'flex min-h-ui-target cursor-default items-center gap-2 rounded-ui-control px-3 text-sm font-medium outline-none not-data-disabled:cursor-pointer data-disabled:text-ui-disabled-fg data-disabled:opacity-70 data-highlighted:ring-2 data-highlighted:ring-ui-focus data-highlighted:ring-inset [&_svg]:size-4 [&_svg]:shrink-0',
        tone === 'danger'
          ? 'text-ui-danger data-highlighted:bg-ui-danger-bg'
          : 'text-ui-fg data-highlighted:bg-ui-subtle',
        className,
      )}
    />
  );
}
