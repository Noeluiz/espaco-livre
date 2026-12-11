import { Building2, LockKeyhole } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Card, Container } from '@/components/ui/layout';
import { getOwner } from '@/server/auth';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: 'Entrar · EspaçoLivre',
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await getOwner()) redirect('/admin');

  return (
    <>
      <header className="border-b border-ui-border bg-ui-surface">
        <Container className="flex min-h-17 items-center justify-between gap-3 py-2">
          <Link
            href="/"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2.5 rounded-ui-control font-bold text-ui-primary"
          >
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-lg bg-ui-primary text-ui-on-primary"
            >
              <Building2 className="size-4" />
            </span>
            EspaçoLivre
          </Link>
          <p className="text-end text-xs font-semibold text-ui-muted sm:text-sm">
            Área do proprietário
          </p>
        </Container>
      </header>
      <main className="min-h-[calc(100svh-4.25rem)] bg-ui-paper">
        <Container className="grid min-h-[calc(100svh-4.25rem)] items-center gap-8 py-8 sm:py-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-14">
          <Card className="mx-auto w-full max-w-md !p-5 sm:!p-9">
            <span
              aria-hidden="true"
              className="mb-5 grid size-11 place-items-center rounded-ui-control bg-ui-selected text-ui-primary"
            >
              <LockKeyhole className="size-5" />
            </span>
            <h1 className="text-[clamp(1.8rem,4vw,2.45rem)] leading-[1.1] font-bold tracking-ui-heading text-balance">
              Bem-vindo de volta
            </h1>
            <p className="mt-2 mb-7 text-sm leading-6 text-ui-muted">
              Entre para acessar seu painel de gestão.
            </p>
            <LoginForm />
          </Card>
          <figure className="relative hidden min-h-[34rem] overflow-hidden rounded-ui-hero bg-ui-nav lg:block">
            <Image
              src="/catalog/hero.webp"
              alt="Chácara com piscina e terraço ao entardecer"
              fill
              loading="eager"
              sizes="(min-width: 1280px) 620px, (min-width: 1024px) 50vw, 0px"
              className="object-cover"
            />
            <figcaption className="absolute right-4 bottom-4 rounded-full bg-ui-nav px-3 py-1.5 text-xs text-ui-on-primary">
              Imagem ilustrativa
            </figcaption>
          </figure>
        </Container>
      </main>
    </>
  );
}
