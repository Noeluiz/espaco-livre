import { publicSlug } from '@/features/catalog/filters';
import { publicImageReference } from '@/features/catalog/queries';
import { spaceId } from '@/features/spaces/schema';
import { imageStorage } from '@/features/spaces/storage';
import { getDatabase } from '@/server/db';

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
};

export async function GET(
  _: Request,
  { params }: RouteContext<'/api/catalogo/espacos/[slug]/fotos/[id]'>,
) {
  const { slug, id } = await params;
  if (!publicSlug.safeParse(slug).success || !spaceId.safeParse(id).success)
    return new Response(null, { status: 404, headers });
  try {
    const reference = await publicImageReference(getDatabase(), slug, id);
    const bytes = reference ? await imageStorage().read(reference) : null;
    return bytes
      ? new Response(new Uint8Array(bytes), {
          headers: { ...headers, 'Content-Type': 'image/webp' },
        })
      : new Response(null, { status: 404, headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
