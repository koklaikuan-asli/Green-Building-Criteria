'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { messages } from '@/lib/i18n';

const t = messages.shell;

const links = [
  { href: '/', label: t.navAssessments, match: (p: string) => p === '/' || p === '/import' || p.startsWith('/assess') || p.startsWith('/results') },
  { href: '/pipeline', label: t.navPipeline, match: (p: string) => p.startsWith('/pipeline') },
  { href: '/methodology', label: t.navMethodology, match: (p: string) => p.startsWith('/methodology') },
];

export default function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const toggleRef = useRef<HTMLButtonElement>(null);
  // Phones only: the nav collapses behind a Menu button (issue #4). Wider screens always show it.
  const [open, setOpen] = useState(false);
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    // Close the menu after navigating to another page.
    setShownFor(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      // Keep keyboard users where they were: back on the Menu button.
      toggleRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={open ? 'site-header is-open' : 'site-header'}>
      <div className="wrap header-inner">
        <Link href="/" className="brand">
          <svg className="brand-logo" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 21c3-6 7-9 13-11" />
            <path d="M5 19C4 11 10 5 21 5c0 11-6 17-14 16" />
          </svg>
          <span>
            <span className="brand-name">{t.brandName}</span>
            <span className="brand-sub">{t.brandSub}</span>
          </span>
        </Link>
        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          {t.menu}
        </button>
        <nav id="main-nav" aria-label={t.mainNav} className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.match(pathname) ? 'page' : undefined} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
