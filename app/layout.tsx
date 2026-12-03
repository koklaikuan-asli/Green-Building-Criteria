import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Inter, Space_Grotesk } from 'next/font/google';
import SiteHeader from '@/components/SiteHeader';
import StateBar from '@/components/StateBar';
import { messages } from '@/lib/i18n';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const display = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-display' });

const t = messages.shell;

export const metadata: Metadata = {
  title: messages.meta.title,
  description: messages.meta.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`}>
      <body>
        <a href="#content" className="skip-link">{t.skipLink}</a>
        <aside className="mockbar" aria-label={t.mockBannerLabel}>
          {t.mockBanner} <Link href="/states">{t.mockBannerLink}</Link>
        </aside>
        <SiteHeader />
        <Suspense fallback={null}>
          <StateBar />
        </Suspense>
        <div id="content" tabIndex={-1} className="content-target">
          {children}
        </div>
      </body>
    </html>
  );
}
