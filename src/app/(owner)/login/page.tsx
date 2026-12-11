import { Building2, LockKeyhole } from 'lucide-react';
import type { Metadata } from 'next';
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
      <main>
        <Container className="grid items-center gap-7 pt-8 pb-12 sm:pt-14 lg:grid-cols-[minmax(24rem,1fr)_minmax(0,1fr)] lg:gap-8">
          <Card className="w-full max-w-xl sm:p-8">
            <span
              aria-hidden="true"
              className="mb-5 grid size-11 place-items-center rounded-ui-control bg-ui-selected text-ui-primary"
            >
              <LockKeyhole className="size-5" />
            </span>
            <h1 className="text-[clamp(1.8rem,5vw,2.65rem)] leading-[1.1] font-bold tracking-ui-heading">
              Bem-vindo de volta
            </h1>
            <p className="mt-2 mb-7 text-sm leading-6 text-ui-muted">
              Entre para acessar seu painel de gestão.
            </p>
            <LoginForm />
          </Card>
          <div
            aria-hidden="true"
            className="relative hidden min-h-104 overflow-hidden rounded-ui-hero bg-ui-primary lg:block [background-image:radial-gradient(ellipse_at_80%_18%,var(--ds-primary),var(--ds-primary-active))]"
          >
            <div className="absolute inset-0 opacity-45 [background-image:linear-gradient(to_right,#ffffff1f_1px,transparent_1px),linear-gradient(to_bottom,#ffffff1f_1px,transparent_1px)] [background-size:30px_30px] [mask-image:linear-gradient(110deg,transparent,#000)]" />
            <div className="absolute right-[12%] bottom-[-32%] aspect-square w-[70%] rounded-full border-29 border-white/12" />
            <div className="absolute right-[27%] bottom-[-20%] aspect-square w-[54%] rounded-full border-2 border-white/24" />
          </div>
        </Container>
      </main>
    </>
  );
}
