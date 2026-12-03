'use server';

import { z } from 'zod';
import { revalidateStatusViews } from '@/lib/data/revalidate-status';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasAdminSession } from '@/lib/auth/require-admin';
import { logAdminAction } from '@/lib/data/history';
import { propertySchema, propertyFieldError } from '@/lib/validations/property';
import type { ActionResult } from '@/types';
import type { PropertyStatus } from '@/types/database';

const expiredSession = { success: false, message: 'Tu sesión ha caducado. Vuelve a iniciar sesión.' };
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
    return { success: false, message: 'Revisa los campos indicados.', fieldErrors };
  }
  if (!request.success) return { success: false, message: 'Los datos del anuncio no son válidos.' };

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
      ? 'Este anuncio se ha modificado. Recarga la página antes de volver a intentarlo.'
      : 'No se pudo guardar el anuncio. Vuelve a intentarlo.';
    return { success: false, message };
  }

  if (data?.length) {
    const { error: cleanupError } = await storage.remove(data);
    if (cleanupError) console.error('Property photo cleanup:', cleanupError.message);
  }
  await logAdminAction({ action: publish ? 'property.publish' : revision ? 'property.update' : 'property.create', entityType: 'property', entityId: id });
  revalidateStatusViews();
  return { success: true, message: publish ? 'Anuncio publicado.' : 'Anuncio guardado.' };
}

export async function deleteProperty(id: string): Promise<ActionResult> {
  if (!(await hasAdminSession())) return expiredSession;
  const supabase = createAdminClient();

  const { data, error } = await supabase.from('properties').delete().eq('id', id).select('id').maybeSingle();
  if (error?.code === '23503') {
    return { success: false, message: 'El anuncio tiene solicitudes o expedientes asociados. Puedes retirarlo del sitio público.' };
  }
  if (error) return { success: false, message: 'No se pudo eliminar el anuncio. Vuelve a intentarlo.' };
  if (!data) return { success: false, message: 'El anuncio ya no existe.' };

  await logAdminAction({ action: 'property.delete', entityType: 'property', entityId: id });
  revalidateStatusViews();

  return { success: true, message: 'Apartamento borrado.' };
}

export async function updatePropertyStatus(id: string, status: PropertyStatus): Promise<ActionResult> {
  if (!(await hasAdminSession())) return expiredSession;
  const supabase = createAdminClient();
  const { error } = await supabase.from('properties')
    .update(status === 'draft' ? { status, is_published: false } : { status })
    .eq('id', id)
    .select('id')
    .single();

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
  const failure = { success: false, message: 'No se pudo actualizar la publicación.' };
  const properties = supabase.from('properties');
  const draft = isPublished
    ? await properties.update({ status: 'available', is_published: true })
        .eq('id', id).eq('status', 'draft').select('id').maybeSingle()
    : null;

  if (draft?.error) return failure;
  if (!draft?.data) {
    const update = properties.update({ is_published: isPublished }).eq('id', id);
    if (isPublished) update.neq('status', 'draft');
    const { error } = await update.select('id').single();
    if (error) return failure;
  }

  await logAdminAction({
    action: isPublished ? 'property.publish' : 'property.unpublish',
    entityType: 'property',
    entityId: id,
  });
  revalidateStatusViews();

  return { success: true, message: isPublished ? 'Anuncio publicado.' : 'Anuncio retirado.' };
}
