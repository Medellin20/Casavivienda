import { z } from 'zod';
import sharp from 'sharp';
import { hasAdminSession } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

const uuid = z.string().uuid();
const MAX_BYTES = 10 * 1024 * 1024;
const formats = ['jpeg', 'png', 'webp'];

export async function POST(request: Request) {
  if (!(await hasAdminSession())) return new Response(null, { status: 401 });

  const params = new URL(request.url).searchParams;
  const property = uuid.safeParse(params.get('property'));
  const photo = uuid.safeParse(params.get('photo'));
  const length = Number(request.headers.get('content-length'));
  if (!property.success || !photo.success) return new Response(null, { status: 400 });
  if (length > MAX_BYTES) return new Response(null, { status: 413 });

  let compressed: Buffer;
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) return new Response(null, { status: 413 });
    const image = sharp(bytes, { limitInputPixels: 64_000_000 });
    const { format } = await image.metadata();
    if (!format || !formats.includes(format)) return new Response(null, { status: 415 });
    compressed = await image.rotate().resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer();
  } catch {
    return new Response(null, { status: 422 });
  }

  const storage = createAdminClient().storage.from('property-images');
  const { error } = await storage.upload(`${property.data}/${photo.data}.webp`, compressed, {
    contentType: 'image/webp',
    cacheControl: '31536000',
    upsert: true,
  });
  if (error) {
    console.error('Property photo upload:', error.message);
    return new Response(null, { status: 502 });
  }
  return new Response(null, { status: 204 });
}
