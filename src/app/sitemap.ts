import type { MetadataRoute } from 'next';
import { indexableSpaceSlugs } from '@/features/catalog/queries';
import { legalPages } from '@/features/legal/policies';
import { getDatabase } from '@/server/db';
import { publicIndexing } from '@/server/public-metadata';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicIndexing();
  if (!origin) return [];
  const spaces = await indexableSpaceSlugs(getDatabase());
  return [
    '/',
    '/espacos',
    ...legalPages.map(({ path }) => path),
    ...spaces.map(({ slug }) => '/espacos/' + slug),
  ].map((path) => ({ url: new URL(path, origin).href }));
}
