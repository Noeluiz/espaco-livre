import '../../lib/zod';
import { z } from 'zod';
import { daysBetween, maximumDays, validCalendarDay } from './dates';

export const bookingStatuses = [
  'pending',
  'confirmed',
  'rejected',
  'cancelled',
  'completed',
] as const;
export type BookingStatus = (typeof bookingStatuses)[number];
export const statusLabels: Record<BookingStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmada',
  rejected: 'Recusada',
  cancelled: 'Cancelada',
  completed: 'Concluída',
};
export const transitions: Record<BookingStatus, readonly BookingStatus[]> = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['cancelled', 'completed'],
  rejected: [],
  cancelled: [],
  completed: [],
};

export const eventTypes = [
  'Celebração',
  'Casamento',
  'Evento corporativo',
  'Encontro familiar',
  'Outro',
] as const;
export const bookingId = z.uuid();
export const localDay = z
  .string()
  .refine(validCalendarDay, 'Informe uma data válida.');
export const periodFields = { start: localDay, end: localDay };
const validPeriod = ({ start, end }: { start: string; end: string }) => {
  const days = daysBetween(start, end);
  return days >= 0 && days < maximumDays;
};
const periodError = {
  path: ['end'],
  message: 'Escolha de 1 a 30 diárias consecutivas.',
};
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d() .-]{8,24}$/u, 'Informe um telefone válido.')
  .refine(
    (value) => /^\d{8,15}$/u.test(value.replace(/\D/gu, '')),
    'Informe um telefone com 8 a 15 dígitos.',
  );

export const bookingInput = z
  .strictObject({
    ...periodFields,
    fullName: z.string().trim().min(3, 'Informe seu nome completo.').max(100),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(160)
      .pipe(z.email('Informe um e-mail válido.')),
    phone,
    guests: z
      .number()
      .int()
      .positive('Informe a quantidade de convidados.')
      .max(2_147_483_647),
    eventType: z.enum(eventTypes, { error: 'Selecione o tipo de evento.' }),
    notes: z.string().trim().max(600, 'Use até 600 caracteres.'),
    website: z.literal('').optional(),
  })
  .refine(validPeriod, periodError);
export type BookingInput = z.infer<typeof bookingInput>;

export const blockInput = z
  .strictObject({
    ...periodFields,
    spaceId: bookingId,
    reason: z.string().trim().min(3, 'Informe o motivo do bloqueio.').max(160),
  })
  .refine(validPeriod, periodError);
export type BlockInput = z.infer<typeof blockInput>;
export const statusInput = z.strictObject({
  status: z.enum(bookingStatuses).exclude(['pending']),
});

export type BookingReply = {
  id: string;
  start: string;
  end: string;
  bookedDays: number;
  dailyPriceCents: number;
  priceCents: number;
};
export type Availability = {
  today: string;
  last: string;
  unavailable: string[];
};
