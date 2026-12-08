import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Toaster } from 'sonner';
import './globals.css';
import { getSiteUrl } from '@/lib/utils/site-url';

const manrope = localFont({ src: './fonts/manrope.woff2', variable: '--font-manrope', display: 'swap', weight: '400 800' });
const playfair = localFont({ src: './fonts/playfair-display.woff2', variable: '--font-playfair', display: 'swap', weight: '400 700' });

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#142B35',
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
      'Busca, visita y reserva tu próximo alojamiento en España.',
    url: siteUrl,
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/mediterranean-hero.webp'],
    title: 'Casavivienda — Alquiler de apartamentos en España',
    description: 'Encuentra tu próximo alojamiento en España.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${manrope.variable} ${playfair.variable}`}>
      <body className="font-sans">
        {children}
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            style: {
              fontFamily: 'var(--font-manrope)',
            },
          }}
        />
      </body>
    </html>
  );
}
