import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { BottomNav } from '@/components/ui/BottomNav';

export const metadata: Metadata = {
  title: 'AquaMarket — Find Fish Near You',
  description: 'Hyper-local marketplace connecting fish vendors with buyers. Fresh listings every 48 hours.',
  keywords: ['aquarium fish', 'fish market', 'buy fish', 'fish near me', 'fish vendors'],
  openGraph: {
    title: 'AquaMarket — Find Fish Near You',
    description: 'Discover nearby fish vendors with live inventory',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
