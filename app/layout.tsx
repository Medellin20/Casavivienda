import type { Metadata, Viewport } from 'next';
import { Open_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';
import { getSiteUrl } from '@/lib/utils/site-url';

const openSans = Open_Sans({
  subsets: ['latin'],
  variable: '--font-open-sans',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700', '800'],
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Casavivienda — Alquiler de apartamentos en España',
    template: '%s | Casavivienda',
  },
  description:
    'Casavivienda te ayuda a buscar, visitar y reservar apartamentos en alquiler en Madrid, Barcelona, Valencia, Sevilla, Málaga y Alicante.',
  keywords: [
    'alquiler apartamento España',
    'apartamento Madrid',
    'Alquilar apartamento Barcelona',
    'alojamiento para expatriados en España',
    'Casavivienda',
  ],
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    siteName: 'Casavivienda',
    title: 'Casavivienda — Alquiler de apartamentos en España',
    description:
      'Busque, visite y reserve su próximo alojamiento en España.',
    url: siteUrl,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Casavivienda — Alquiler de apartamentos en España',
    description: 'Encuentre su próximo alojamiento en España.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={openSans.variable}>
      <body className="font-sans">
        {children}
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            style: {
              fontFamily: 'var(--font-open-sans)',
            },
          }}
        />
      </body>
    </html>
  );
}
