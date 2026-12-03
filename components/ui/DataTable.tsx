import type { ReactNode } from 'react';
import TableScroll from '@/components/TableScroll';

// A data table in its own scroll box (docs/design-system.md, issue #4, issue #17).
// Children are the table's <caption>, <thead> and <tbody>.

export default function DataTable({
  label,
  minWidth,
  compact,
  flush,
  boxClassName,
  children,
}: {
  /** Names the scroll box for screen readers. */
  label: string;
  /** Minimum width before the box scrolls: sm 560px, md 640px, lg 720px. */
  minWidth?: 'sm' | 'md' | 'lg';
  compact?: boolean;
  /** First column flush with the card's content edge. */
  flush?: boolean;
  boxClassName?: string;
  children: ReactNode;
}) {
  const cls = ['data', minWidth && `data-${minWidth}`, compact && 'data-compact', flush && 'data-flush'].filter(Boolean).join(' ');
  return (
    <TableScroll label={label} className={boxClassName}>
      <table className={cls}>{children}</table>
    </TableScroll>
  );
}
