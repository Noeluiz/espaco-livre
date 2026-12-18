import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import {
  privateRobots,
  publicIndexing,
  publicSiteOrigin,
} from '@/server/public-metadata';
import './globals.css';

const interLatin = localFont({
  src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--ds-inter-latin',
  adjustFontFallback: 'Arial',
});

export function generateMetadata(): Metadata {
  return {
    title: 'EspaçoLivre',
    description: 'Plataforma de gestão e reservas de espaços para eventos.',
    metadataBase: publicSiteOrigin(),
    robots: publicIndexing() ? { index: true, follow: true } : privateRobots,
    applicationName: 'EspaçoLivre',
    appleWebApp: { title: 'EspaçoLivre' },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (process.env.NODE_ENV === 'production') await connection();
  return (
    <html lang="pt-BR" className={interLatin.variable}>
      <body>{children}</body>
    </html>
  );
}
