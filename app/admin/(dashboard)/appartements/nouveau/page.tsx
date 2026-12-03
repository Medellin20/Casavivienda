import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PropertyForm } from '@/components/admin/property-form';

export const metadata: Metadata = { title: 'Añadir una vivienda' };

export default async function NewPropertyPage() {
  return (
    <div>
      <Link
        href="/admin/appartements"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a las viviendas
      </Link>
      <h1 className="mb-6 text-2xl font-extrabold text-ink-900">Añadir una vivienda</h1>

      <div className="max-w-4xl">
        <PropertyForm />
      </div>
    </div>
  );
}
