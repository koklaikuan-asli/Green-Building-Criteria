import type { ReactNode } from 'react';
import { CheckIcon, ErrorIcon, InfoIcon, WarnIcon } from '@/components/Icons';

type Tone = 'error' | 'warning' | 'success' | 'info';

const icons: Record<Tone, ReactNode> = {
  error: <ErrorIcon />,
  warning: <WarnIcon size={20} />,
  success: <CheckIcon size={20} tone="inherit" />,
  info: <InfoIcon tone="brand" />,
};

/**
 * A message about the state of the page. Every error and warning says what went
 * wrong in `title` and what to do next in `children` and `actions`.
 */
export default function Notice({
  id,
  tone,
  title,
  children,
  actions,
}: {
  /** Lets a field point at this notice with aria-describedby. */
  id?: string;
  tone: Tone;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div id={id} className={tone === 'warning' ? 'notice' : `notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {icons[tone]}
      <div className="notice-body">
        <p className="notice-title">{title}</p>
        {children}
        {actions && <div className="notice-actions">{actions}</div>}
      </div>
    </div>
  );
}
