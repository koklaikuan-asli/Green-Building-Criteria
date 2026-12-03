import type { ComponentProps, ReactNode } from 'react';

// Callouts (docs/design-system.md, issue #17): `info` is the green tint for reassurance and
// tips; `warning` is the amber box, e.g. unanswered criteria. With an icon, the icon and
// text sit side by side.

type Tag = 'div' | 'section' | 'aside';

export default function Callout({
  tone = 'info',
  icon,
  as = 'div',
  className,
  children,
  ...rest
}: {
  tone?: 'info' | 'warning';
  icon?: ReactNode;
  as?: Tag;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<'div'>, 'children' | 'className'>) {
  const Tag = as;
  const cls = [tone === 'info' ? 'tint' : 'callout-warning', icon ? 'tint-row' : null, className].filter(Boolean).join(' ');
  return (
    <Tag className={cls} {...rest}>
      {icon}
      {children}
    </Tag>
  );
}
