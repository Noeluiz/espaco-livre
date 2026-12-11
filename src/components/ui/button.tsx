import type { ComponentPropsWithRef, ReactNode } from 'react';
import { classes } from './classes';
import { Spinner } from './loading';

const variants = {
  primary:
    'border-transparent bg-ui-primary text-ui-on-primary enabled:hover:bg-ui-primary-hover enabled:active:bg-ui-primary-active',
  secondary:
    'border-transparent bg-ui-subtle text-ui-primary enabled:hover:bg-ui-selected enabled:active:bg-ui-hover',
  outline:
    'border-ui-control bg-ui-surface text-ui-primary enabled:hover:bg-ui-subtle enabled:active:bg-ui-selected',
  ghost:
    'border-transparent text-ui-primary enabled:hover:bg-ui-subtle enabled:active:bg-ui-selected',
  danger:
    'border-transparent bg-ui-danger text-ui-on-primary enabled:hover:bg-ui-danger-hover enabled:active:bg-ui-danger-hover',
};

const sizes = {
  sm: 'min-h-ui-target gap-1.5 px-3 text-ui-label',
  md: 'min-h-12 gap-2 px-4 text-ui-label',
  lg: 'min-h-13 gap-2.5 px-5 text-ui-body',
};

const iconSizes = {
  sm: 'size-ui-target',
  md: 'size-12',
  lg: 'size-13',
};

type ButtonOptions = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
};

type ButtonProps = ComponentPropsWithRef<'button'> &
  ButtonOptions & {
    leadingIcon?: ReactNode;
    children: ReactNode;
  };

type ButtonFrameProps = ComponentPropsWithRef<'button'> &
  ButtonOptions & {
    iconOnly?: boolean;
  };

function ButtonFrame({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  type = 'button',
  iconOnly = false,
  children,
  ...props
}: ButtonFrameProps) {
  const ariaDisabled =
    props['aria-disabled'] === true || props['aria-disabled'] === 'true';

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      data-variant={variant}
      className={classes(
        'ui-focus inline-flex shrink-0 items-center justify-center rounded-ui-control border text-center leading-tight font-semibold motion-safe:transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:bg-ui-disabled disabled:text-ui-disabled-fg',
        ariaDisabled
          ? 'cursor-not-allowed border-transparent bg-ui-disabled text-ui-disabled-fg'
          : classes('cursor-pointer', variants[variant]),
        iconOnly ? iconSizes[size] : sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Button({
  children,
  leadingIcon,
  loading,
  ...props
}: ButtonProps) {
  return (
    <ButtonFrame {...props} loading={loading}>
      {loading ? (
        <Spinner size="sm" />
      ) : (
        leadingIcon && (
          <span aria-hidden="true" className="shrink-0 [&_svg]:size-4">
            {leadingIcon}
          </span>
        )
      )}
      {children}
    </ButtonFrame>
  );
}

type IconButtonProps = Omit<
  ButtonProps,
  'children' | 'leadingIcon' | 'aria-label'
> & {
  icon: ReactNode;
  label: string;
};

export function IconButton({
  icon,
  label,
  loading,
  variant = 'ghost',
  ...props
}: IconButtonProps) {
  return (
    <ButtonFrame
      {...props}
      aria-label={label}
      iconOnly
      variant={variant}
      loading={loading}
    >
      {loading ? (
        <Spinner size="sm" />
      ) : (
        <span aria-hidden="true" className="[&_svg]:size-5">
          {icon}
        </span>
      )}
    </ButtonFrame>
  );
}
