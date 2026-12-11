import type { ReactNode } from 'react';
import { requireSpaceOwner } from '@/features/spaces/portal-access';

export default async function SpacesLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireSpaceOwner();
  return children;
}
