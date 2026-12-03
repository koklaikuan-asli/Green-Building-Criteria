import Link from 'next/link';
import { LockIcon } from '@/components/Icons';
import { Callout } from '@/components/ui';
import { messages } from '@/lib/i18n';

const t = messages.browserOnlyNote;

/** Reminder that drafts live only in this browser. */
export default function BrowserOnlyNote({ action }: { action?: React.ReactNode }) {
  return (
    <Callout icon={<LockIcon />}>
      <div className="stack gap-4">
        <p className="text">
          <strong>{t.title}</strong> {t.body}{' '}
          <Link href="/your-data">{t.link}</Link>
        </p>
        {action}
      </div>
    </Callout>
  );
}
