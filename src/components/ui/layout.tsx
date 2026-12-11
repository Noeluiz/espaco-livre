import type {
  ComponentPropsWithoutRef,
  ComponentPropsWithRef,
  ReactNode,
} from 'react';
import { classes } from './classes';

const widths = { content: 'max-w-3xl', wide: 'max-w-7xl' };

export function Container({
  size = 'wide',
  className,
  ...props
}: ComponentPropsWithRef<'div'> & {
  size?: keyof typeof widths;
}) {
  return (
    <div
      {...props}
      className={classes(
        'mx-auto w-full min-w-0 px-4 sm:px-ui-gutter lg:px-10',
        widths[size],
        className,
      )}
    />
  );
}

export function Card({
  as: Element = 'div',
  tone = 'surface',
  className,
  ...props
}: ComponentPropsWithoutRef<'div'> & {
  as?: 'div' | 'article';
  tone?: 'surface' | 'muted';
}) {
  return (
    <Element
      {...props}
      className={classes(
        'min-w-0 rounded-ui-panel border border-ui-border p-5 shadow-ui-panel sm:p-ui-gutter',
        tone === 'muted' ? 'bg-ui-subtle' : 'bg-ui-surface',
        className,
      )}
    />
  );
}

export function Separator({
  className,
  ...props
}: ComponentPropsWithRef<'hr'>) {
  return (
    <hr
      {...props}
      className={classes('border-0 border-t border-ui-border', className)}
    />
  );
}

export function PageHeader({
  title,
  description,
  actions,
  as: Heading = 'h1',
  tone = 'default',
  className,
  ...props
}: Omit<ComponentPropsWithRef<'header'>, 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  as?: 'h1' | 'h2';
  tone?: 'default' | 'inverted';
}) {
  return (
    <header
      {...props}
      className={classes(
        'flex min-w-0 flex-wrap items-end justify-between gap-4',
        className,
      )}
    >
      <div className="min-w-0">
        <Heading
          className={classes(
            'font-bold tracking-ui-heading',
            Heading === 'h1'
              ? 'ui-page-title text-ui-display leading-[1.05] sm:text-ui-display-md lg:text-ui-display-lg'
              : 'text-ui-heading leading-tight',
            tone === 'inverted' ? 'text-ui-on-primary' : 'text-ui-fg',
          )}
        >
          {title}
        </Heading>
        {description && (
          <p
            className={classes(
              'mt-2 max-w-xl text-ui-label leading-6 sm:text-ui-body',
              tone === 'inverted'
                ? 'text-ui-on-primary-muted'
                : 'text-ui-muted',
            )}
          >
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
