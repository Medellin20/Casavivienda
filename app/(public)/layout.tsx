import { StatusAutoRefresh } from '@/components/shared/status-auto-refresh';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { PublicPageContent } from '@/components/layout/public-page-content';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="public-site-layout flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3">Saltar al contenido</a>
      <StatusAutoRefresh />
      <Navbar />
      <PublicPageContent>{children}</PublicPageContent>
      <Footer />
    </div>
  );
}
