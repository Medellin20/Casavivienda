const euroOptions = {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
  useGrouping: 'always',
} satisfies Intl.NumberFormatOptions;

const wholeEuroFormat = new Intl.NumberFormat('es-ES', { ...euroOptions, minimumFractionDigits: 0 });
const centsEuroFormat = new Intl.NumberFormat('es-ES', { ...euroOptions, minimumFractionDigits: 2 });

export function formatPrice(amount: number): string {
  const formatter = Number.isInteger(amount) ? wholeEuroFormat : centsEuroFormat;
  return formatter.format(amount);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatDateShort(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatSurface(m2: number): string {
  return `${m2.toLocaleString('es-ES')} m²`;
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
