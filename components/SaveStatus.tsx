import { CheckIcon, ClockIcon, ErrorIcon } from '@/components/Icons';

export type SaveState = 'saved' | 'saving' | 'failed';

/** Autosave indicator for Project details and the Pillar screens. */
export default function SaveStatus({ state }: { state: SaveState }) {
  return (
    <span className={`save-status save-status-${state}`} role="status" aria-live="polite">
      {state === 'saved' && <><CheckIcon tone="inherit" />Saved in this browser</>}
      {state === 'saving' && <><ClockIcon />Saving…</>}
      {state === 'failed' && <><ErrorIcon size={18} tone="inherit" />Not saved</>}
    </span>
  );
}
