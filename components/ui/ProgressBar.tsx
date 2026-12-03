import { messages } from '@/lib/i18n';

// Progress bar (docs/design-system.md, issue #17). Its value is usually also shown as text
// beside it; `label` names the bar for screen readers.

type Size = 'sm' | 'md' | 'lg';

export default function ProgressBar({
  percent,
  size = 'sm',
  width,
  label = messages.progressBar.defaultLabel,
}: {
  /** 0–100; values outside are clamped. */
  percent: number;
  size?: Size;
  /** `fixed` is 120px wide; `fill` takes the free space in a row. */
  width?: 'fixed' | 'fill';
  label?: string;
}) {
  const value = Math.round(Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0)));
  const cls = ['bar', size !== 'sm' && `bar-${size}`, width && `bar-${width}`].filter(Boolean).join(' ');
  return (
    <div className={cls} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span style={{ width: `${value}%` }} />
    </div>
  );
}
