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
            'fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-ui-panel border border-ui-border bg-ui-surface p-4 font-ui text-ui-fg shadow-ui-overlay sm:max-h-[calc(100dvh-3rem)] sm:p-ui-gutter ' +
            (size === 'wide' ? 'max-w-5xl' : 'max-w-lg')
          }
        >
          <div className="flex items-start justify-between gap-3 border-b border-ui-border pb-3">
            <div className="min-w-0 pt-1">
              <Primitive.Title className="text-xl leading-tight font-bold tracking-tight wrap-anywhere">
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
