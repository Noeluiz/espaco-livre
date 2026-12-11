import type { MetadataRoute } from 'next';
import { publicIndexing } from '@/server/public-metadata';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const origin = publicIndexing();
  return {
    rules: {
      userAgent: '*',
      disallow: origin ? ['/admin', '/login', '/design-system', '/api'] : '/',
    },
    sitemap: origin ? new URL('/sitemap.xml', origin).href : undefined,
  };
}
