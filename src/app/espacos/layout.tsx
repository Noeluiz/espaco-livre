import type { ReactNode } from 'react';
import { PublicFrame } from '@/features/catalog/ui/public-frame';

export default function CatalogLayout({ children }: { children: ReactNode }) {
  return <PublicFrame>{children}</PublicFrame>;
}
