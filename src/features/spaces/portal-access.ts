import 'server-only';

import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getOwner } from '@/server/auth';

export const requireSpaceOwner = cache(async () => {
  const owner = await getOwner();
  if (!owner) redirect('/login');
  return owner;
});
