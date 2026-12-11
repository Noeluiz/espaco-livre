import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter/wght.css';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function OwnerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-ui-canvas font-ui text-ui-fg">{children}</div>
  );
}
