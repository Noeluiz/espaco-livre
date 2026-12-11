import { publicSlug } from '@/features/catalog/filters';
import {
  previewWidth,
  readPublicPhoto,
} from '@/features/catalog/photo-variant';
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
  request: Request,
  { params }: RouteContext<'/api/catalogo/espacos/[slug]/fotos/[id]'>,
) {
  const { slug, id } = await params;
  if (!publicSlug.safeParse(slug).success || !spaceId.safeParse(id).success)
    return new Response(null, { status: 404, headers });
  try {
    const reference = await publicImageReference(getDatabase(), slug, id);
    const shape = new URL(request.url).searchParams.get('w');
    const width = previewWidth(shape);
    if (shape !== null && width === null)
      return new Response(null, { status: 400, headers });
    const bytes = reference
      ? await readPublicPhoto(imageStorage(), reference, width)
      : null;
    return bytes
      ? new Response(new Uint8Array(bytes), {
          headers: { ...headers, 'Content-Type': 'image/webp' },
        })
      : new Response(null, { status: 404, headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
