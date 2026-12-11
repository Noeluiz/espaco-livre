import type { Metadata } from 'next';
import { connection } from 'next/server';
import { catalogFacets, featuredSpaces } from '@/features/catalog/queries';
import { HomeView } from '@/features/catalog/ui/home-view';
import { getDatabase } from '@/server/db';

export const metadata: Metadata = {
  title: 'EspaçoLivre',
  description:
    'Encontre chácaras, salões e espaços ao ar livre para seu próximo evento. Compare fotos, comodidades e preços por diária.',
};

export default async function Home() {
  await connection();
  try {
    const db = getDatabase();
    const [facets, spaces] = await Promise.all([
      catalogFacets(db, false),
      featuredSpaces(db),
    ]);
    return <HomeView facets={facets} spaces={spaces} />;
  } catch {
    return <HomeView facets={null} spaces={[]} />;
  }
}
