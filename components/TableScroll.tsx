import type { ReactNode } from 'react';

/**
 * A wide table that scrolls sideways inside its own box on narrow screens, so the page never
 * does (issue #4). The box can take keyboard focus, so it can be scrolled with the arrow keys.
 */
export default function TableScroll({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className ? `table-box ${className}` : 'table-box'} role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
