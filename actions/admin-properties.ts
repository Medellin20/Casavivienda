'use server';

import { z } from 'zod';
import { revalidateStatusViews } from '@/lib/data/revalidate-status';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasAdminSession } from '@/lib/auth/require-admin';
import { logAdminAction } from '@/lib/data/history';
import { propertySchema, propertyFieldError } from '@/lib/validations/property';
import type { ActionResult } from '@/types';
import type { PropertyStatus } from '@/types/database';

const expiredSession = { success: false, message: 'Votre session a expiré. Reconnectez-vous.' };
const listingRequest = z.object({
  id: z.string().uuid(),
  revision: z.string().datetime({ offset: true }).nullable(),
  publish: z.boolean(),
  photos: z.array(z.object({ id: z.string().uuid(), uploaded: z.boolean() })),
  mainId: z.string().uuid().nullable(),
}).refine(({ photos }) => new Set(photos.map(({ id }) => id)).size === photos.length);

export async function saveProperty(input: unknown, options: unknown): Promise<ActionResult> {
  if (!(await hasAdminSession())) return expiredSession;
  const parsed = propertySchema.safeParse(input);
  const request = listingRequest.safeParse(options);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map(({ path }) => [path[0], [propertyFieldError]]));
    return { success: false, message: 'Vérifiez les champs indiqués.', fieldErrors };
  }
  if (!request.success) return { success: false, message: 'Les données de l’annonce sont invalides.' };

  const { id, revision, publish, photos, mainId } = request.data;
  const supabase = createAdminClient();
  const storage = supabase.storage.from('property-images');
  const cover = photos.some((photo) => photo.id === mainId) ? mainId : photos[0]?.id;
  const orderedPhotos = photos.map((photo) => {
    const base = { id: photo.id, is_main: photo.id === cover };
    if (!photo.uploaded) return base;
    const storage_path = `${id}/${photo.id}.webp`;
    return { ...base, storage_path, url: storage.getPublicUrl(storage_path).data.publicUrl };
  });

  const { data, error } = await supabase.rpc('save_property_listing', {
    listing_id: id, listing: parsed.data, photos: orderedPhotos, publish,
    editing: revision !== null, expected_revision: revision,
  });
  if (error) {
    console.error('save_property_listing:', error.message);
    const message = ['40001', '23505'].includes(error.code)
      ? 'Cette annonce a été modifiée. Rechargez la page avant de réessayer.'
      : 'Impossible d’enregistrer l’annonce. Réessayez.';
    return { success: false, message };
  }

  if (data?.length) {
    const { error: cleanupError } = await storage.remove(data);
    if (cleanupError) console.error('Property photo cleanup:', cleanupError.message);
  }
  await logAdminAction({ action: publish ? 'property.publish' : revision ? 'property.update' : 'property.create', entityType: 'property', entityId: id });
  revalidateStatusViews();
  return { success: true, message: publish ? 'Annonce publiée.' : 'Annonce enregistrée.' };
}

export async function deleteProperty(id: string): Promise<ActionResult> {
  if (!(await hasAdminSession())) return expiredSession;
  const supabase = createAdminClient();

  const { error } = await supabase.from('properties').delete().eq('id', id);
  if (error) {
    return { success: false, message: 'No se puede eliminar este alojamiento. Compruebe que todavía existe y que ninguna carpeta bloquea su eliminación.' };
  }

  await logAdminAction({ action: 'property.delete', entityType: 'property', entityId: id });
  revalidateStatusViews();

  return { success: true, message: 'Apartamento borrado.' };
}

export async function updatePropertyStatus(id: string, status: PropertyStatus): Promise<ActionResult> {
  if (!(await hasAdminSession())) return expiredSession;
  const supabase = createAdminClient();
  const { data, error } = await supabase.from('properties').update({ status }).eq('id', id).select('slug').single();

  if (error) {
    return { success: false, message: 'No se puede actualizar el estado.' };
  }

  await logAdminAction({ action: 'property.status_change', entityType: 'property', entityId: id, details: { status } });
  revalidateStatusViews();

  return { success: true, message: 'Situación actualizada.' };
}

export async function togglePropertyPublish(id: string, isPublished: boolean): Promise<ActionResult> {
  if (!(await hasAdminSession())) return expiredSession;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('properties')
    .update({ is_published: isPublished })
    .eq('id', id)
    .select('slug')
    .single();

  if (error) {
    return { success: false, message: 'No se pudo actualizar la publicación.' };
  }

  await logAdminAction({
    action: isPublished ? 'property.publish' : 'property.unpublish',
    entityType: 'property',
    entityId: id,
  });
  revalidateStatusViews();

  return { success: true, message: isPublished ? 'Anuncio publicado.' : 'Anuncio retirado.' };
}
