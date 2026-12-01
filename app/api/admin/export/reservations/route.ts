import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { isValidAdminSessionToken } from '@/lib/auth/admin-session';
import { ADMIN_SESSION_COOKIE, RESERVATION_STATUS_LABELS } from '@/lib/utils/constants';
import { createAdminClient } from '@/lib/supabase/admin';

function escapeCsvValue(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(_request: NextRequest) {
  const token = cookies().get(ADMIN_SESSION_COOKIE)?.value;
  const isAuthenticated = await isValidAdminSessionToken(token);

  if (!isAuthenticated) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data: reservations, error } = await supabase
    .from('reservations')
    .select('*, properties(title, city), clients(first_name, last_name, email, phone)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: 'Error al recuperar datos.' }, { status: 500 });
  }

  const headers = [
    'Referencia',
    'Vivienda',
    'Ciudad',
    'Cliente',
    'E-mail',
    'Teléfono',
    'Entrada deseada',
    'Duración (meses)',
    'Ocupantes',
    'Animales de compañía',
    'Ocupación',
    'Ingresos mensuales',
    'Situación',
    'Creado el',
  ];

  const rows = (reservations ?? []).map((r: any) => [
    r.reference,
    r.properties?.title,
    r.properties?.city,
    `${r.clients?.first_name} ${r.clients?.last_name}`,
    r.clients?.email,
    r.clients?.phone,
    r.desired_move_in_date,
    r.duration_months,
    r.occupants_count,
    r.has_pets ? 'Sí' : 'No',
    r.profession,
    r.monthly_income,
    RESERVATION_STATUS_LABELS[r.status] ?? r.status,
    r.created_at,
  ]);

  const csv = [headers, ...rows].map((row) => row.map(escapeCsvValue).join(',')).join('\n');
  const bom = '\uFEFF'; // BOM pour un affichage correct des accents dans Excel

  return new NextResponse(bom + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="reservations-${new Date().toISOString().split('T')[0]}.csv"`,
    },
  });
}
