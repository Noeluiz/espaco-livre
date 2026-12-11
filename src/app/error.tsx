'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/layout';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="min-h-svh bg-ui-canvas font-ui text-ui-fg">
      <Container className="max-w-3xl py-18 sm:py-28">
        <h1 className="font-display text-4xl text-ui-nav">Algo deu errado</h1>
        <p role="alert" className="mt-3 mb-6 text-ui-muted">
          Tente carregar a página novamente ou volte ao início.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Button onClick={reset}>Tentar novamente</Button>
          <Link
            href="/"
            className="ui-focus rounded-sm font-semibold text-ui-primary underline"
          >
            Voltar ao início
          </Link>
        </div>
      </Container>
    </main>
  );
}
