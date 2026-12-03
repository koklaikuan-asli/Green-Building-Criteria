import { createElement, type ComponentProps } from 'react';

// A bordered surface (docs/design-system.md, issue #17).

type Padding = 'default' | 'lg' | 'compact' | 'flush';
type Tag = 'div' | 'section' | 'article' | 'aside' | 'form';

export default function Card<T extends Tag = 'div'>({
  as,
  padding = 'default',
  className,
  ...rest
}: { as?: T; padding?: Padding } & ComponentProps<T>) {
  const cls = ['card', padding !== 'default' && `card-${padding}`, className].filter(Boolean).join(' ');
  return createElement(as ?? 'div', { ...(rest as object), className: cls });
}
