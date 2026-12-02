import Link from 'next/link';
import { LockIcon } from '@/components/Icons';

/** Reminder that drafts live only in this browser. */
export default function BrowserOnlyNote({ action }: { action?: React.ReactNode }) {
  return (
    <div className="tint tint-row">
      <LockIcon />
      <div className="stack gap-4">
        <p className="text">
          <strong>Drafts are saved only in this browser on this device.</strong> Clearing browser data, or switching to
          another browser or device, loses them. Export a JSON file to keep a copy or share it.{' '}
          <Link href="/your-data">How your data is kept</Link>
        </p>
        {action}
      </div>
    </div>
  );
}
