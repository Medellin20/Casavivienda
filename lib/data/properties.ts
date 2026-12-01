import { createClient } from '@/lib/supabase/server';
import type { Amenity, Property, PropertyImage, PropertyWithRelations } from '@/types/database';
import type { PropertyFilters } from '@/types';

const PAGE_SIZE = 9;

function mapRelations(row: any): PropertyWithRelations {
  const images: PropertyImage[] = (row.property_images ?? []).sort(
    (a: PropertyImage, b: PropertyImage) => a.sort_order - b.sort_order
  );
  const amenities: Amenity[] = (row.property_amenities ?? [])
    .map((pa: any) => pa.amenities)
    .filter(Boolean);

  return { ...row, property_images: images, amenities };
}

/** Liste paginée + filtrée des biens PUBLIÉS pour le catalogue public. */
export async function getPublishedProperties(filters: PropertyFilters = {}) {
  const supabase = createClient();
  const page = filters.page && filters.page > 0 ? filters.page : 1;
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from('properties')
    .select(
      `*, property_images(*), property_amenities(amenities(*))`,
      { count: 'exact' }
    )
    .eq('is_published', true)
    .neq('status', 'draft');

  // La ville reste le premier critère de classement, y compris entre deux pages.
  query = query.order('city', { ascending: true });

  if (filters.city) query = query.eq('city', filters.city);
  if (filters.minPrice) query = query.gte('monthly_price', filters.minPrice);
  if (filters.maxPrice) query = query.lte('monthly_price', filters.maxPrice);
  if (filters.bedrooms) query = query.gte('bedrooms', filters.bedrooms);
  if (filters.propertyType) query = query.eq('property_type', filters.propertyType);

  switch (filters.sort) {
    case 'price_asc':
      query = query.order('monthly_price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('monthly_price', { ascending: false });
      break;
    case 'surface':
      query = query.order('surface_m2', { ascending: false });
      break;
    case 'recent':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    console.error('getPublishedProperties error:', error.message);
    return { properties: [] as PropertyWithRelations[], total: 0, page, pageSize: PAGE_SIZE };
  }

  return {
    properties: (data ?? []).map(mapRelations),
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  };
}

/** Détail d'un bien publié par son slug (page /appartements/[slug]). */
export async function getPropertyBySlug(slug: string): Promise<PropertyWithRelations | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('properties')
    .select(`*, property_images(*), property_amenities(amenities(*))`)
    .eq('slug', slug)
    .eq('is_published', true)
    .neq('status', 'draft')
    .maybeSingle();

  if (error || !data) return null;
  return mapRelations(data);
}

/** Biens similaires : même ville, statut disponible, en excluant le bien courant. */
export async function getSimilarProperties(property: Property, limit = 3) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('properties')
    .select(`*, property_images(*), property_amenities(amenities(*))`)
    .eq('is_published', true)
    .eq('city', property.city)
    .neq('id', property.id)
    .neq('status', 'draft')
    .limit(limit);

  if (error) return [];
  return (data ?? []).map(mapRelations);
}

/** Liste des villes disponibles avec biens publiés (pour les filtres). */
export async function getAvailableCities(): Promise<string[]> {
  const supabase = createClient();
  const query = supabase
    .from('properties')
    .select('city')
    .eq('is_published', true)
    .neq('status', 'draft')
    .returns<Pick<Property, 'city'>[]>();
  const { data, error } = await query;

  if (error || !data) return [];
  return Array.from(new Set(data.map((r) => r.city))).sort((a, b) => a.localeCompare(b, 'es-ES'));
}

/** Villes ayant au moins un logement publié, avec leur nombre d'annonces. */
export async function getAvailableCityCounts(): Promise<{ city: string; count: number }[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('properties')
    .select('city')
    .eq('is_published', true)
    .neq('status', 'draft')
    .returns<Pick<Property, 'city'>[]>();

  if (error || !data) return [];
  const counts = new Map<string, number>();
  for (const row of data) counts.set(row.city, (counts.get(row.city) ?? 0) + 1);
  return Array.from(counts, ([city, count]) => ({ city, count }))
    .sort((a, b) => a.city.localeCompare(b.city, 'es-ES'));
}

/** Annonces publiées de l’accueil, avec les biens mis en avant en priorité. */
export async function getFeaturedProperties(limit = 6) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('properties')
    .select(`*, property_images(*), property_amenities(amenities(*))`)
    .eq('is_published', true)
    .neq('status', 'draft')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return [];
  return (data ?? []).map(mapRelations);
}

/** Tous les slugs publiés — utilisé par sitemap.ts. */
export async function getAllPublishedSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('properties')
    .select('slug, updated_at')
    .eq('is_published', true)
    .neq('status', 'draft');

  if (error || !data) return [];
  return data;
}
