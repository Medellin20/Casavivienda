import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { getPropertyByIdAdmin } from '@/lib/data/admin-properties';
import { PropertyForm } from '@/components/admin/property-form';

export const metadata: Metadata = { title: 'Editar un bien' };
export const dynamic = 'force-dynamic';

export default async function EditPropertyPage({ params }: { params: { id: string } }) {
  const property = await getPropertyByIdAdmin(params.id);
  if (!property) notFound();

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/appartements"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a las viviendas
        </Link>
        {property.is_published && property.status !== 'draft' && (
          <Link
            href={`/appartements/${property.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-canal-600 hover:underline"
          >
            Véase la página pública
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      <h1 className="mb-6 text-2xl font-extrabold text-ink-900">{property.title || 'Editar el anuncio'}</h1>
      <div className="max-w-4xl">
        <PropertyForm property={property} initialPhotos={property.property_photos} />
      </div>
    </div>
  );
}
