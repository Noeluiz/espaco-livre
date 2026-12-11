import type { ReactNode } from 'react';
import '@fontsource-variable/inter/wght.css';

export default function OwnerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-ui-canvas font-ui text-ui-fg">{children}</div>
  );
}
