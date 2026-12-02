import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const display = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'GreenAfford Criteria Checker (mockup)',
  description: 'Clickable UI mockup of the GreenAfford Criteria Checker. Sample data only.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`}>
      <body>
        <div className="mockbar">Clickable mockup · sample data only · nothing is saved</div>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
