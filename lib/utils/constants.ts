export const CONTACT_EMAIL = 'contactscasavivienda@gmail.com';

export const SPANISH_CITIES = [
  'Madrid',
  'Barcelona',
  'Valencia',
  'Sevilla',
  'Málaga',
  'Alicante',
] as const;

export const PROPERTY_TYPES = [
  { value: 'appartement', label: 'Apartamento' },
  { value: 'studio', label: 'Estudio' },
  { value: 'maison', label: 'Casa' },
  { value: 'chambre', label: 'Habitación' },
  { value: 'loft', label: 'Loft' },
  { value: 'duplex', label: 'Dúplex' },
  { value: 'villa', label: 'Villa' },
  { value: 'terrain', label: 'Terreno' },
] as const;

export const PROPERTY_STATUS_LABELS: Record<string, { label: string; colorClass: string }> = {
  draft: { label: 'Borrador', colorClass: 'bg-status-draft' },
  available: { label: 'Disponible', colorClass: 'bg-status-available' },
  reserved: { label: 'Reservado', colorClass: 'bg-status-reserved' },
  rented: { label: 'Alquilado', colorClass: 'bg-status-rented' },
  unavailable: { label: 'No disponible', colorClass: 'bg-status-draft' },
};

export const VIEWING_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  payment_pending: 'Pago pendiente',
  paid: 'Pagado',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  completed: 'Finalizada',
};

export const VIEWING_FEE = 50;

export const RESERVATION_STATUS_LABELS: Record<string, string> = {
  submitted: 'Enviada',
  under_review: 'En revisión',
  accepted: 'Aceptada',
  rejected: 'Denegada',
  awaiting_guarantee: 'Pendiente de garantía',
  guarantee_paid: 'Garantía recibida',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
};

export const GUARANTEE_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: 'A la espera de la transferencia',
  payment_declared: 'Transferencia declarada',
  payment_received: 'Transferencia recibida',
  reservation_confirmed: 'Reserva confirmada',
  refund_requested: 'Reembolso solicitado',
  refund_processing: 'Reembolso en curso',
  refunded: 'Reembolsada',
  cancelled: 'Cancelada',
};

export const REFUND_STATUS_LABELS: Record<string, string> = {
  requested: 'Solicitado',
  approved: 'Aprobado',
  processing: 'En tramitación',
  refunded: 'Reembolsado',
  rejected: 'Denegado',
};

export const TIME_SLOTS = [
  '09:00 - 09:30',
  '10:00 - 10:30',
  '11:00 - 11:30',
  '13:00 - 13:30',
  '14:00 - 14:30',
  '15:00 - 15:30',
  '16:00 - 16:30',
  '17:00 - 17:30',
];

export const AMENITY_ICON_MAP: Record<string, string> = {
  wifi: 'Wifi',
  heating: 'Flame',
  equipped_kitchen: 'CookingPot',
  washing_machine: 'WashingMachine',
  dishwasher: 'Utensils',
  parking: 'SquareParking',
  balcony: 'DoorOpen',
  elevator: 'ArrowUpDown',
  garden: 'Trees',
  cellar: 'Warehouse',
  bike_storage: 'Bike',
  air_conditioning: 'Wind',
};

export const ADMIN_SESSION_COOKIE = 'renl_admin_session';
export const FAVORITES_COOKIE = 'renl_favorites';
