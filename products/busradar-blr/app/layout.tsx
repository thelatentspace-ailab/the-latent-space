import type { Metadata, Viewport } from 'next';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'BusRadar BLR: BMTC buses on a map',
  description: 'See BMTC buses move across Bengaluru, find which bus to take, and follow it to your stop.',
  appleWebApp: { capable: true, title: 'BusRadar', statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eef1f4' }, { media: '(prefers-color-scheme: dark)', color: '#182028' }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
