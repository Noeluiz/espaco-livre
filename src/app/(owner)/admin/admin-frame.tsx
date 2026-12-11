import {
  Building2,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { classes } from '@/components/ui/classes';
import { Container } from '@/components/ui/layout';
import { spaceListPath } from '@/features/spaces/schema';
import { LogoutButton } from './logout-button';

const navigation = [
  {
    section: 'overview',
    href: '/admin',
    label: 'Visão geral',
    icon: LayoutDashboard,
  },
  {
    section: 'spaces',
    href: spaceListPath,
    label: 'Meus espaços',
    icon: Building2,
  },
  {
    section: 'bookings',
    href: '/admin/reservas',
    label: 'Reservas',
    icon: ClipboardList,
  },
  {
    section: 'calendar',
    href: '/admin/calendario',
    label: 'Calendário',
    icon: CalendarDays,
  },
  {
    section: 'finance',
    href: '/admin/financeiro',
    label: 'Financeiro',
    icon: Wallet,
  },
] as const;

export function AdminFrame({
  section,
  children,
}: {
  section: (typeof navigation)[number]['section'];
  children: ReactNode;
}) {
  const current = navigation.find((item) => item.section === section);
  return (
    <div className="admin-frame grid min-h-svh grid-cols-1 content-start bg-ui-canvas lg:grid-cols-[13.25rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:content-stretch">
      <a
        href="#conteudo-admin"
        className="ui-focus sr-only z-50 rounded-ui-control bg-ui-surface px-4 py-3 focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>
      <header className="border-b border-ui-border bg-ui-surface lg:col-start-2 lg:row-start-1">
        <Container className="flex min-h-15 max-w-[100rem] items-center justify-between gap-3 py-1.5 sm:min-h-16">
          <Link
            href="/"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2.5 rounded-ui-control font-extrabold tracking-tight text-ui-primary lg:hidden"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-ui-primary text-ui-on-primary">
              <Building2 aria-hidden="true" className="size-4" />
            </span>
            EspaçoLivre
          </Link>
          <p className="hidden items-center gap-2.5 text-sm text-ui-muted lg:flex">
            Área do proprietário
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <strong className="font-semibold text-ui-fg">
              {current?.label}
            </strong>
          </p>
          <LogoutButton />
        </Container>
      </header>
      <aside className="border-b border-ui-border bg-ui-surface px-2 py-1.5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:border-0 lg:bg-ui-nav lg:px-3.5 lg:py-0 lg:text-ui-on-primary lg:[--ds-focus:var(--ds-accent)]">
        <div className="lg:sticky lg:top-0">
          <Link
            href="/"
            className="ui-focus mb-7 hidden min-h-16 items-center gap-2.5 border-b border-white/15 px-2.5 font-extrabold tracking-tight text-white lg:flex"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ui-accent text-ui-nav">
              <Building2 aria-hidden="true" className="size-4" />
            </span>
            EspaçoLivre
          </Link>
          <nav
            aria-label="Painel do proprietário"
            className="grid grid-cols-5 gap-0.5 sm:gap-1 lg:grid-cols-1 lg:gap-1.5"
          >
            {navigation.map(({ section: item, href, label, icon: Icon }) => (
              <Link
                key={item}
                href={href}
                aria-current={section === item ? 'page' : undefined}
                className={classes(
                  'ui-focus flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-ui-control px-0.5 py-1 text-center text-[0.65rem] leading-tight motion-safe:transition-colors sm:flex-row sm:gap-2 sm:px-3 sm:text-sm lg:justify-start lg:gap-3 lg:text-left',
                  section === item
                    ? 'bg-ui-selected font-bold text-ui-primary lg:bg-ui-accent lg:text-ui-nav'
                    : 'font-medium text-ui-muted hover:bg-ui-subtle lg:text-ui-on-primary-muted lg:hover:bg-white/10',
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span className="min-w-0 wrap-anywhere">{label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <main
        id="conteudo-admin"
        tabIndex={-1}
        className="min-w-0 pb-12 lg:col-start-2 lg:row-start-2"
      >
        <Container className="max-w-[100rem] pt-5 sm:pt-8">
          {children}
        </Container>
      </main>
    </div>
  );
}
