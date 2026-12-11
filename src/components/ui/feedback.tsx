import type { ComponentPropsWithRef, ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { classes } from './classes';

const tones = {
  neutral: 'bg-ui-subtle text-ui-muted',
  success: 'bg-ui-success-bg text-ui-success',
  warning: 'bg-ui-warning-bg text-ui-warning',
  danger: 'bg-ui-danger-bg text-ui-danger',
  info: 'bg-ui-info-bg text-ui-info',
};

export function Badge({
  tone = 'neutral',
  dot,
  className,
  children,
  ...props
}: ComponentPropsWithRef<'span'> & {
  tone?: keyof typeof tones;
  dot?: boolean;
}) {
  return (
    <span
      {...props}
      className={classes(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-semibold',
        tones[tone],
        className,
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  );
}

const alertIcons = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  info: Info,
};

export function Alert({
  tone = 'info',
  title,
  announce = false,
  children,
  className,
  ...props
}: Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  tone?: keyof typeof alertIcons;
  title: ReactNode;
  announce?: boolean;
}) {
  const Icon = alertIcons[tone];

  return (
    <div
      {...props}
      role={announce ? (tone === 'danger' ? 'alert' : 'status') : props.role}
      className={classes(
        'flex items-start gap-3 rounded-ui-control border border-current/15 px-3.5 py-3 text-sm leading-6',
        tones[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 wrap-anywhere">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  ...props
}: Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  icon?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      {...props}
      className={classes(
        'flex flex-col items-center gap-2.5 rounded-ui-panel border border-dashed border-ui-control bg-ui-subtle p-4 text-center sm:p-ui-gutter',
        className,
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className="flex size-11 items-center justify-center rounded-ui-control bg-ui-surface text-ui-primary [&_svg]:size-5"
        >
          {icon}
        </span>
      )}
      <p className="text-base font-semibold text-ui-fg">{title}</p>
      <p className="max-w-sm text-sm leading-6 text-ui-muted">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
