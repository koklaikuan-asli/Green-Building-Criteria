'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { messages } from '@/lib/i18n';
import { screenForPath } from '@/lib/mockStates';

const t = messages.stateBar;

/** Mockup only: switches the current screen between its designed states. */
export default function StateBar() {
  const pathname = usePathname() ?? '/';
  const current = useSearchParams()?.get('state') ?? 'default';
  const screen = screenForPath(pathname);
  if (!screen || screen.states.length < 2) return null;

  return (
    <nav aria-label={t.nav} className="statebar">
      <div className="wrap statebar-inner">
        <span className="statebar-label">{t.label}</span>
        {screen.states.map((s) => (
          <Link
            key={s.key}
            href={s.key === 'default' ? pathname : `${pathname}?state=${s.key}`}
            aria-current={s.key === current ? 'true' : undefined}
            scroll={false}
          >
            {s.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
