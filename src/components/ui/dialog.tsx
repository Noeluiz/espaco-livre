'use client';

import * as Primitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { IconButton } from './button';

type DialogProps = Pick<
  ComponentProps<typeof Primitive.Root>,
  'open' | 'defaultOpen' | 'onOpenChange'
> & {
  trigger?: ReactElement;
  title: string;
  description: string;
  children?: ReactNode;
  actions?: ReactNode;
  size?: 'default' | 'wide';
  onKeyDown?: ComponentProps<typeof Primitive.Content>['onKeyDown'];
  onCloseAutoFocus?: ComponentProps<
    typeof Primitive.Content
  >['onCloseAutoFocus'];
};

export function Dialog({
  trigger,
  title,
  description,
  children,
  actions,
  size = 'default',
  onKeyDown,
  onCloseAutoFocus,
  ...props
}: DialogProps) {
  return (
    <Primitive.Root {...props}>
      {trigger && <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>}
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-40 bg-ui-overlay" />
        <Primitive.Content
          onKeyDown={onKeyDown}
          onCloseAutoFocus={onCloseAutoFocus}
          className={
            'fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-ui-hero border border-ui-border bg-ui-surface p-5 font-ui text-ui-fg shadow-ui-overlay sm:p-ui-gutter ' +
            (size === 'wide' ? 'max-w-5xl' : 'max-w-lg')
          }
        >
          <div className="flex items-start justify-between gap-3">
            <div className="pt-1">
              <Primitive.Title className="text-xl font-bold tracking-tight">
                {title}
              </Primitive.Title>
              <Primitive.Description className="mt-2 text-sm leading-6 text-ui-muted">
                {description}
              </Primitive.Description>
            </div>
            <DialogClose>
              <IconButton label="Fechar diálogo" icon={<X />} size="sm" />
            </DialogClose>
          </div>
          {children && <div className="mt-5">{children}</div>}
          {actions && (
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              {actions}
            </div>
          )}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

export function DialogClose({ children }: { children: ReactElement }) {
  return <Primitive.Close asChild>{children}</Primitive.Close>;
}
