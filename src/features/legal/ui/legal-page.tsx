import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Container } from '@/components/ui/layout';
import { PublicFrame } from '@/features/catalog/ui/public-frame';
import { publicPageMetadata } from '@/server/public-metadata';
import { privacyContact } from '../contact';
import { legalPages, privacy } from '../policies';

export function legalMetadata(policy: (typeof legalPages)[number]) {
  return publicPageMetadata({
    title: policy.title + ' · EspaçoLivre',
    description: policy.description,
    path: policy.path,
  });
}

export function LegalPage({ policy }: { policy: (typeof legalPages)[number] }) {
  const contact = policy.path === privacy.path ? privacyContact() : undefined;
  return (
    <PublicFrame>
      <main id="conteudo" tabIndex={-1}>
        <Container className="max-w-4xl py-8 sm:py-14">
          <Link
            href="/"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2 rounded-ui-control text-sm font-semibold text-ui-primary hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao início
          </Link>
          <article className="mt-4 rounded-ui-panel border border-ui-border bg-ui-surface p-5 shadow-ui-panel sm:p-10">
            <header className="border-b border-ui-border pb-6">
              <h1 className="font-display text-[clamp(2rem,6vw,3.5rem)] leading-tight tracking-ui-heading text-ui-nav">
                {policy.title}
              </h1>
              <p className="mt-4 rounded-ui-control bg-ui-subtle px-4 py-3 text-sm leading-6 text-ui-muted">
                Minuta sujeita à revisão antes da operação comercial.
              </p>
            </header>
            {policy.sections.map(({ title, paragraphs }) => (
              <section key={title} className="mt-7">
                <h2 className="text-xl font-bold text-ui-nav">{title}</h2>
                {paragraphs.map((paragraph) => (
                  <p key={paragraph} className="mt-2 leading-7 text-ui-muted">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
            {policy.path === privacy.path && (
              <section className="mt-7">
                <h2 className="text-xl font-bold text-ui-nav">
                  Seus direitos e solicitações
                </h2>
                <p className="mt-2 leading-7 text-ui-muted">
                  Você pode solicitar acesso, correção e, quando aplicável,
                  eliminação de dados pessoais. Podemos pedir informações
                  mínimas para verificar a titularidade. Alguns registros podem
                  exigir retenção por obrigação ou outra hipótese prevista em
                  lei.
                </p>
                <p className="mt-2 leading-7 text-ui-muted">
                  {contact ? (
                    <a
                      href={
                        'mailto:' +
                        encodeURIComponent(contact).replace('%40', '@')
                      }
                      className="ui-focus wrap-anywhere rounded-sm font-semibold text-ui-primary underline"
                    >
                      Enviar solicitação para {contact}
                    </a>
                  ) : (
                    'O canal para solicitações será definido antes da operação comercial.'
                  )}
                </p>
              </section>
            )}
            <nav
              aria-label="Outros documentos"
              className="mt-8 flex flex-wrap gap-x-5 border-t border-ui-border pt-3"
            >
              {legalPages
                .filter(({ path }) => path !== policy.path)
                .map(({ path, title }) => (
                  <Link
                    key={path}
                    href={path}
                    className="ui-focus inline-flex min-h-ui-target items-center rounded-sm text-sm font-semibold text-ui-primary underline underline-offset-4"
                  >
                    {title}
                  </Link>
                ))}
            </nav>
          </article>
        </Container>
      </main>
    </PublicFrame>
  );
}
