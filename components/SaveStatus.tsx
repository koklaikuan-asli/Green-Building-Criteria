import { CheckIcon, ClockIcon, ErrorIcon } from '@/components/Icons';
import { messages } from '@/lib/i18n';

export type SaveState = 'saved' | 'saving' | 'failed';

const t = messages.saveStatus;

/** Autosave indicator for Project details and the Pillar screens. */
export default function SaveStatus({ state }: { state: SaveState }) {
  return (
    <span className={`save-status save-status-${state}`} role="status" aria-live="polite">
      {state === 'saved' && <><CheckIcon tone="inherit" />{t.saved}</>}
      {state === 'saving' && <><ClockIcon />{t.saving}</>}
      {state === 'failed' && <><ErrorIcon size={18} tone="inherit" />{t.failed}</>}
    </span>
  );
}
