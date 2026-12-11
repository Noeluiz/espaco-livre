import { eq } from 'drizzle-orm';
import type { Database } from './connection';
import {
  amenities,
  occupancies,
  payments,
  reservations,
  spaceAmenities,
  spaceImages,
  spaces,
  users,
} from './schema';

const ownerIds = {
  serra: '10000000-0000-4000-8000-000000000001',
  vale: '10000000-0000-4000-8000-000000000002',
};

const spaceIds = {
  serra: '20000000-0000-4000-8000-000000000001',
  vale: '20000000-0000-4000-8000-000000000002',
};

const amenityIds = {
  parking: '30000000-0000-4000-8000-000000000001',
  kitchen: '30000000-0000-4000-8000-000000000002',
  accessible: '30000000-0000-4000-8000-000000000003',
};

const reservationIds = {
  pending: '40000000-0000-4000-8000-000000000001',
  confirmed: '40000000-0000-4000-8000-000000000002',
  cancelled: '40000000-0000-4000-8000-000000000003',
  rejected: '40000000-0000-4000-8000-000000000004',
  completed: '40000000-0000-4000-8000-000000000005',
};

function eventPeriod(day: string) {
  return {
    startsAt: new Date(day + 'T14:00:00-03:00'),
    endsAt: new Date(day + 'T21:00:00-03:00'),
  };
}

const exampleReservations: (typeof reservations.$inferInsert)[] = [
  {
    id: reservationIds.pending,
    spaceId: spaceIds.serra,
    customerName: 'Convidado Exemplo A',
    customerEmail: 'convidado-a@example.test',
    notes: 'Encontro de demonstração.',
    priceCents: 85_000,
    ...eventPeriod('2027-01-15'),
  },
  {
    id: reservationIds.confirmed,
    spaceId: spaceIds.serra,
    customerName: 'Convidado Exemplo B',
    customerEmail: 'convidado-b@example.test',
    priceCents: 85_000,
    ...eventPeriod('2027-01-16'),
  },
  {
    id: reservationIds.cancelled,
    spaceId: spaceIds.serra,
    customerName: 'Convidado Exemplo C',
    customerEmail: 'convidado-c@example.test',
    priceCents: 85_000,
    ...eventPeriod('2027-01-17'),
  },
  {
    id: reservationIds.rejected,
    spaceId: spaceIds.vale,
    customerName: 'Convidado Exemplo D',
    customerEmail: 'convidado-d@example.test',
    priceCents: 62_000,
    ...eventPeriod('2027-01-16'),
  },
  {
    id: reservationIds.completed,
    spaceId: spaceIds.vale,
    customerName: 'Convidado Exemplo E',
    customerEmail: 'convidado-e@example.test',
    priceCents: 62_000,
    ...eventPeriod('2026-11-15'),
  },
];

export async function seedDevelopment(db: Database) {
  await db.transaction(async (tx) => {
    await tx
      .insert(users)
      .values([
        {
          id: ownerIds.serra,
          name: 'Proprietária Exemplo Serra',
          email: 'serra@example.test',
        },
        {
          id: ownerIds.vale,
          name: 'Proprietário Exemplo Vale',
          email: 'vale@example.test',
        },
      ])
      .onConflictDoNothing({ target: users.id });

    await tx
      .insert(spaces)
      .values([
        {
          id: spaceIds.serra,
          ownerId: ownerIds.serra,
          slug: 'chacara-exemplo-serra',
          name: 'Chácara Exemplo Serra',
          description: 'Espaço fictício com área aberta.',
          capacity: 80,
          priceCents: 85_000,
        },
        {
          id: spaceIds.vale,
          ownerId: ownerIds.vale,
          slug: 'salao-exemplo-vale',
          name: 'Salão Exemplo Vale',
          description: 'Salão fictício coberto.',
          capacity: 45,
          priceCents: 62_000,
        },
      ])
      .onConflictDoNothing({ target: spaces.id });

    await tx
      .insert(spaceImages)
      .values([
        {
          id: '50000000-0000-4000-8000-000000000001',
          spaceId: spaceIds.serra,
          url: 'https://example.test/imagens/serra.jpg',
          altText: 'Área externa fictícia',
          position: 0,
        },
        {
          id: '50000000-0000-4000-8000-000000000002',
          spaceId: spaceIds.vale,
          url: 'https://example.test/imagens/vale.jpg',
          altText: 'Salão coberto fictício',
          position: 0,
        },
      ])
      .onConflictDoNothing({ target: spaceImages.id });

    await tx
      .insert(amenities)
      .values([
        {
          id: amenityIds.parking,
          slug: 'estacionamento',
          name: 'Estacionamento',
        },
        { id: amenityIds.kitchen, slug: 'cozinha', name: 'Cozinha' },
        {
          id: amenityIds.accessible,
          slug: 'acesso-sem-degraus',
          name: 'Acesso sem degraus',
        },
      ])
      .onConflictDoNothing({ target: amenities.id });

    await tx
      .insert(spaceAmenities)
      .values([
        { spaceId: spaceIds.serra, amenityId: amenityIds.parking },
        { spaceId: spaceIds.serra, amenityId: amenityIds.kitchen },
        { spaceId: spaceIds.vale, amenityId: amenityIds.kitchen },
        { spaceId: spaceIds.vale, amenityId: amenityIds.accessible },
      ])
      .onConflictDoNothing({
        target: [spaceAmenities.spaceId, spaceAmenities.amenityId],
      });

    const added = await tx
      .insert(reservations)
      .values(exampleReservations)
      .onConflictDoNothing({ target: reservations.id })
      .returning({ id: reservations.id });
    const addedIds = new Set(added.map(({ id }) => id));
    const transitions = [
      [reservationIds.confirmed, 'confirmed'],
      [reservationIds.cancelled, 'confirmed'],
      [reservationIds.cancelled, 'cancelled'],
      [reservationIds.rejected, 'rejected'],
      [reservationIds.completed, 'confirmed'],
      [reservationIds.completed, 'completed'],
    ] as const;

    for (const [id, status] of transitions) {
      if (addedIds.has(id)) {
        await tx
          .update(reservations)
          .set({ status })
          .where(eq(reservations.id, id));
      }
    }

    await tx
      .insert(occupancies)
      .values([
        {
          id: '60000000-0000-4000-8000-000000000001',
          spaceId: spaceIds.serra,
          reason: 'Manutenção fictícia',
          ...eventPeriod('2027-01-15'),
        },
        {
          id: '60000000-0000-4000-8000-000000000002',
          spaceId: spaceIds.vale,
          reason: 'Uso particular fictício',
          ...eventPeriod('2027-01-23'),
        },
      ])
      .onConflictDoNothing({ target: occupancies.id });

    await tx
      .insert(payments)
      .values([
        {
          id: '70000000-0000-4000-8000-000000000001',
          reservationId: reservationIds.confirmed,
          amountCents: 25_000,
          method: 'pix',
          paidAt: new Date('2026-12-05T16:00:00-03:00'),
          reference: 'EXEMPLO-SINAL-01',
        },
        {
          id: '70000000-0000-4000-8000-000000000002',
          reservationId: reservationIds.completed,
          amountCents: 62_000,
          method: 'bank_transfer',
          paidAt: new Date('2026-11-15T13:00:00-03:00'),
          reference: 'EXEMPLO-QUITACAO-02',
        },
      ])
      .onConflictDoNothing({ target: payments.id });
  });
}
