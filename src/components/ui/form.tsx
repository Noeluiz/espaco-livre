import type { ComponentPropsWithRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { classes } from './classes';

type FieldState = 'error' | 'success';
type FieldProps = { state?: FieldState };

const fieldClass =
  'ui-focus block min-h-12 w-full rounded-ui-control border border-ui-control bg-ui-surface px-3 py-2.5 text-ui-body text-ui-fg placeholder:text-ui-muted enabled:hover:border-ui-primary disabled:cursor-not-allowed disabled:border-ui-border disabled:bg-ui-disabled disabled:text-ui-disabled-fg aria-invalid:border-ui-danger data-[state=success]:border-ui-success';

export function Label({ className, ...props }: ComponentPropsWithRef<'label'>) {
  return (
    <label
      {...props}
      className={classes(
        'text-ui-label leading-5 font-semibold text-ui-fg',
        className,
      )}
    />
  );
}

export function Input({
  className,
  state,
  ...props
}: ComponentPropsWithRef<'input'> & FieldProps) {
  return (
    <input
      {...props}
      aria-invalid={props['aria-invalid'] ?? (state === 'error' || undefined)}
      data-state={state}
      className={classes(fieldClass, className)}
    />
  );
}

export function Textarea({
  className,
  state,
  ...props
}: ComponentPropsWithRef<'textarea'> & FieldProps) {
  return (
    <textarea
      {...props}
      aria-invalid={props['aria-invalid'] ?? (state === 'error' || undefined)}
      data-state={state}
      className={classes(fieldClass, 'min-h-26 resize-y', className)}
    />
  );
}

export function Select({
  className,
  state,
  children,
  ...props
}: ComponentPropsWithRef<'select'> & FieldProps) {
  return (
    <div className="relative">
      <select
        {...props}
        aria-invalid={props['aria-invalid'] ?? (state === 'error' || undefined)}
        data-state={state}
        className={classes(
          fieldClass,
          'appearance-none pe-10 forced-colors:appearance-auto',
          className,
        )}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-ui-muted forced-colors:hidden"
      />
    </div>
  );
}

export function Checkbox({
  className,
  state,
  ...props
}: Omit<ComponentPropsWithRef<'input'>, 'type'> & FieldProps) {
  return (
    <input
      {...props}
      type="checkbox"
      aria-invalid={props['aria-invalid'] ?? (state === 'error' || undefined)}
      data-state={state}
      className={classes(
        'ui-focus size-5 shrink-0 cursor-pointer accent-ui-primary disabled:cursor-not-allowed aria-invalid:ring-2 aria-invalid:ring-ui-danger data-[state=success]:ring-2 data-[state=success]:ring-ui-success',
        className,
      )}
    />
  );
}
