import {
  Building2,
  CalendarDays,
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
  return (
    <>
      <header className="border-b border-ui-border bg-ui-surface">
        <Container className="flex min-h-17 max-w-[100rem] items-center justify-between gap-3 py-2">
          <Link
            href="/"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2.5 rounded-ui-control font-bold text-ui-primary"
          >
            <Building2 aria-hidden="true" className="size-5" />
            EspaçoLivre
          </Link>
          <LogoutButton />
        </Container>
      </header>
      <div className="mx-auto grid min-h-[calc(100svh-4.25rem)] max-w-[100rem] content-start lg:grid-cols-[14rem_minmax(0,1fr)] lg:content-stretch">
        <aside className="bg-ui-primary px-4 py-3 text-ui-on-primary lg:px-5 lg:py-8">
          <nav
            aria-label="Painel do proprietário"
            className="grid grid-cols-5 gap-1 lg:grid-cols-1"
          >
            {navigation.map(({ section: item, href, label, icon: Icon }) => (
              <Link
                key={item}
                href={href}
                aria-current={section === item ? 'page' : undefined}
                className={classes(
                  'flex min-h-ui-target min-w-0 flex-col items-center justify-center gap-0.5 rounded-ui-control px-1 py-1 text-center text-[0.7rem] leading-tight hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-3 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm lg:justify-start lg:text-left',
                  section === item
                    ? 'bg-white/12 font-semibold'
                    : 'text-ui-on-primary-muted',
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" /> {label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 pb-12">
          <Container className="pt-7 sm:pt-10">{children}</Container>
        </main>
      </div>
    </>
  );
}
