import type { ReactNode } from 'react';

// Status badge: bands, answered state, factor status (docs/design-system.md, issue #17).

export type BadgeTone = 'green' | 'amber' | 'red' | 'strong';

export default function Badge({
  tone,
  large,
  wrap,
  className,
  children,
}: {
  tone: BadgeTone;
  large?: boolean;
  /** Let a long badge wrap onto several lines. */
  wrap?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const cls = ['pill', `pill-${tone}`, large && 'pill-lg', wrap && 'pill-wrap', className].filter(Boolean).join(' ');
  return <span className={cls}>{children}</span>;
}
