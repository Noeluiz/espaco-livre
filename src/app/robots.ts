import type { MetadataRoute } from 'next';
import { publicIndexing } from '@/server/public-metadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      disallow: publicIndexing()
        ? ['/admin', '/login', '/design-system', '/api']
        : '/',
    },
  };
}
