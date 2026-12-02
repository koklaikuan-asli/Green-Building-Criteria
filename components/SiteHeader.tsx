'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Assessments', match: (p: string) => p === '/' || p.startsWith('/assess') || p.startsWith('/results') },
  { href: '/pipeline', label: 'Agency pipeline', match: (p: string) => p.startsWith('/pipeline') },
  { href: '/methodology', label: 'Methodology', match: (p: string) => p.startsWith('/methodology') },
];

export default function SiteHeader() {
  const pathname = usePathname() ?? '/';
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link href="/" className="brand">
          <svg className="brand-logo" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 21c3-6 7-9 13-11" />
            <path d="M5 19C4 11 10 5 21 5c0 11-6 17-14 16" />
          </svg>
          <span>
            <span className="brand-name">GreenAfford</span>
            <span className="brand-sub">Criteria Checker · MVP</span>
          </span>
        </Link>
        <nav aria-label="Main" className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.match(pathname) ? 'page' : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
