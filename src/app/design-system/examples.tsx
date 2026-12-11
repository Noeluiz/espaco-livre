'use client';

import { CalendarDays, Ellipsis, MapPin, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Dialog, DialogClose } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/feedback';
import { Card } from '@/components/ui/layout';
import { Pagination } from '@/components/ui/pagination';
import { Table } from '@/components/ui/table';

const reservations = [
  {
    name: 'Chácara Horizonte',
    date: '19',
    status: 'Confirmada',
    tone: 'success',
  },
  { name: 'Salão Jardim', date: '20', status: 'Pendente', tone: 'warning' },
  {
    name: 'Recanto das Palmeiras',
    date: '21',
    status: 'Cancelada',
    tone: 'danger',
  },
  { name: 'Sítio Boa Vista', date: '22', status: 'Solicitada', tone: 'info' },
  { name: 'Casa do Lago', date: '23', status: 'Confirmada', tone: 'success' },
  { name: 'Espaço Ipê', date: '24', status: 'Confirmada', tone: 'success' },
  { name: 'Villa das Flores', date: '26', status: 'Pendente', tone: 'warning' },
  { name: 'Pátio do Cedro', date: '28', status: 'Solicitada', tone: 'info' },
  {
    name: 'Jardim das Oliveiras',
    date: '29',
    status: 'Confirmada',
    tone: 'success',
  },
] as const;

const pageSize = 3;

export function TableExample() {
  const [page, setPage] = useState(1);
  const start = (page - 1) * pageSize;
  const visibleReservations = reservations.slice(start, start + pageSize);

  return (
    <Card>
      <Table caption="Reservas de exemplo">
        <thead>
          <tr>
            <th scope="col">Espaço</th>
            <th scope="col">Data</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {visibleReservations.map(({ name, date, status, tone }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>
                <time dateTime={'2026-12-' + date}>{date} dez</time>
              </td>
              <td>
                <Badge tone={tone} dot>
                  {status}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ui-muted">
          {start + 1}–{start + visibleReservations.length} de{' '}
          {reservations.length} reservas
        </p>
        <Pagination
          page={page}
          totalPages={Math.ceil(reservations.length / pageSize)}
          onPageChange={setPage}
          label="Paginação das reservas de exemplo"
        />
      </div>
    </Card>
  );
}

export function InteractiveExamples() {
  const [summary, setSummary] = useState('Escolha uma informação para exibir.');

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card as="article">
        <h3 className="text-base font-bold">Diálogo</h3>
        <p className="mt-1 mb-4 text-sm leading-6 text-ui-muted">
          Confira um resumo da reserva demonstrativa.
        </p>
        <Dialog
          trigger={
            <Button leadingIcon={<CalendarDays />}>Abrir diálogo</Button>
          }
          title="Revisar reserva de exemplo"
          description="Confira os dados da solicitação fictícia."
          actions={
            <DialogClose>
              <Button>Concluir revisão</Button>
            </DialogClose>
          }
        >
          <div className="grid gap-1.5 rounded-ui-control bg-ui-subtle p-4 text-sm">
            <p className="font-semibold">Chácara Horizonte</p>
            <p className="text-ui-muted">19 de dezembro · 14h às 20h</p>
            <div>
              <Badge tone="warning" dot>
                Pendente
              </Badge>
            </div>
          </div>
        </Dialog>
      </Card>
      <Card as="article">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">Menu de ações</h3>
            <p className="mt-1 text-sm leading-6 text-ui-muted">
              Informações rápidas sobre a reserva.
            </p>
          </div>
          <DropdownMenu
            align="end"
            trigger={
              <IconButton
                icon={<Ellipsis />}
                label="Abrir menu de ações"
                size="sm"
                variant="outline"
              />
            }
          >
            <DropdownMenuItem
              onSelect={() => setSummary('19 de dezembro, das 14h às 20h.')}
            >
              <CalendarDays aria-hidden="true" /> Mostrar data
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setSummary('Chácara Horizonte, Atibaia, SP.')}
            >
              <MapPin aria-hidden="true" /> Mostrar local
            </DropdownMenuItem>
            <DropdownMenuItem disabled>
              <Share2 aria-hidden="true" /> Compartilhar
            </DropdownMenuItem>
          </DropdownMenu>
        </div>
        <p
          role="status"
          className="mt-4 rounded-ui-control bg-ui-subtle px-3 py-2.5 text-sm text-ui-muted"
        >
          {summary}
        </p>
      </Card>
    </div>
  );
}
