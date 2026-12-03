import Link from 'next/link';
import type { ComponentProps } from 'react';

// Buttons and button-styled links (docs/design-system.md, issue #17).

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface Look {
  variant?: ButtonVariant;
  /** 44px compact button. */
  small?: boolean;
}

function classes({ variant = 'secondary', small }: Look, extra?: string) {
  return ['btn', `btn-${variant}`, small && 'btn-sm', extra].filter(Boolean).join(' ');
}

/** A real <button>. Defaults to type="button" so it never submits a form by accident. */
export function Button({ variant, small, className, type = 'button', ...rest }: Look & ComponentProps<'button'>) {
  return <button type={type} className={classes({ variant, small }, className)} {...rest} />;
}

/** A link that looks like a button, for moving to another page. */
export function ButtonLink({ variant, small, className, ...rest }: Look & ComponentProps<typeof Link>) {
  return <Link className={classes({ variant, small }, className)} {...rest} />;
}
