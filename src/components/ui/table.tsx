import type { ComponentPropsWithRef } from 'react';
import { classes } from './classes';

export function Table({
  caption,
  className,
  children,
  ...props
}: ComponentPropsWithRef<'table'> & {
  caption: string;
}) {
  return (
    <div
      className="ui-focus max-w-full overflow-x-auto rounded-ui-panel border border-ui-border"
      role="region"
      aria-label={caption}
      tabIndex={0}
    >
      <table
        {...props}
        className={classes(
          'w-full border-collapse bg-ui-surface text-left text-sm text-ui-fg',
          '[&_thead]:bg-ui-subtle [&_th]:font-semibold [&_tbody_tr]:border-t [&_tbody_tr]:border-ui-border [&_tbody_tr:hover]:bg-ui-canvas',
          '[&_td]:px-2.5 [&_td]:py-3.5 [&_th]:px-2.5 [&_th]:py-3.5 sm:[&_td]:px-4 sm:[&_th]:px-4',
          className,
        )}
      >
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
