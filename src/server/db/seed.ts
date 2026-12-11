import { and, eq, isNull } from 'drizzle-orm';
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

    const insertedSpaces = await tx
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
      .onConflictDoNothing({ target: spaces.id })
      .returning({ id: spaces.id });

    const insertedSpaceIds = new Set(insertedSpaces.map(({ id }) => id));
    const images = [
      {
        id: '50000000-0000-4000-8000-000000000001',
        spaceId: spaceIds.serra,
        url: 'demo:chacara-serra',
        altText: 'Varanda de madeira e piscina da chácara',
        position: 0,
      },
      {
        id: '50000000-0000-4000-8000-000000000002',
        spaceId: spaceIds.vale,
        url: 'demo:salao-vale',
        altText: 'Salão com janelas amplas voltadas para o jardim',
        position: 0,
      },
    ].filter(({ spaceId }) => insertedSpaceIds.has(spaceId));
    if (images.length) await tx.insert(spaceImages).values(images);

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

    const links = [
      { spaceId: spaceIds.serra, amenityId: amenityIds.parking },
      { spaceId: spaceIds.serra, amenityId: amenityIds.kitchen },
      { spaceId: spaceIds.vale, amenityId: amenityIds.kitchen },
      { spaceId: spaceIds.vale, amenityId: amenityIds.accessible },
    ].filter(({ spaceId }) => insertedSpaceIds.has(spaceId));
    if (links.length) await tx.insert(spaceAmenities).values(links);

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

const extraAmenities = [
  {
    id: '30000000-0000-4000-8000-000000000004',
    slug: 'piscina',
    name: 'Piscina',
  },
  {
    id: '30000000-0000-4000-8000-000000000005',
    slug: 'churrasqueira',
    name: 'Churrasqueira',
  },
  { id: '30000000-0000-4000-8000-000000000006', slug: 'wifi', name: 'Wi-Fi' },
  {
    id: '30000000-0000-4000-8000-000000000007',
    slug: 'banheiros',
    name: 'Banheiros',
  },
  {
    id: '30000000-0000-4000-8000-000000000008',
    slug: 'area-coberta',
    name: 'Área coberta',
  },
] as const;

const otherSpaces = [
  {
    id: '20000000-0000-4000-8000-000000000003',
    ownerId: ownerIds.serra,
    slug: 'salao-exemplo-jardim',
    name: 'Salão Exemplo Jardim',
    description:
      'Salão fictício com janelas voltadas para o jardim e espaço para recepções.',
    category: 'Salão de festas',
    city: 'Valinhos',
    state: 'SP',
    capacity: 120,
    priceCents: 94_000,
    isActive: true,
    image: 'demo:salao-vale',
    altText: 'Interior do salão com mesas e luz natural',
    amenitySlugs: ['wifi', 'banheiros', 'area-coberta'],
  },
  {
    id: '20000000-0000-4000-8000-000000000004',
    ownerId: ownerIds.serra,
    slug: 'area-exemplo-ipe',
    name: 'Área Exemplo Ipê',
    description:
      'Área fictícia para encontros ao ar livre, com varanda e gramado.',
    category: 'Área de lazer',
    city: 'Itatiba',
    state: 'SP',
    capacity: 52,
    priceCents: 46_500,
    isActive: false,
    image: 'demo:chacara-serra',
    altText: 'Piscina ao lado da varanda coberta',
    amenitySlugs: ['piscina', 'churrasqueira', 'banheiros'],
  },
] as const;

export async function seedManagedSpaces(db: Database) {
  await db.transaction(async (tx) => {
    await tx
      .insert(amenities)
      .values([...extraAmenities])
      .onConflictDoNothing();
    const amenityBySlug = new Map(
      (
        await tx
          .select({ id: amenities.id, slug: amenities.slug })
          .from(amenities)
      ).map(({ id, slug }) => [slug, id]),
    );
    const legacy = [
      {
        id: spaceIds.serra,
        category: 'Chácara',
        city: 'Campinas',
        file: 'serra',
        demo: 'demo:chacara-serra',
      },
      {
        id: spaceIds.vale,
        category: 'Salão de festas',
        city: 'Jundiaí',
        file: 'vale',
        demo: 'demo:salao-vale',
      },
    ];
    for (const { id, category, city, file, demo } of legacy) {
      await tx
        .update(spaces)
        .set({ category, city, state: 'SP' })
        .where(and(eq(spaces.id, id), isNull(spaces.city)));
      await tx
        .update(spaceImages)
        .set({ url: demo })
        .where(
          and(
            eq(spaceImages.spaceId, id),
            eq(
              spaceImages.url,
              'https://example.test/imagens/' + file + '.jpg',
            ),
          ),
        );
    }
    for (const { image, altText, amenitySlugs, ...space } of otherSpaces) {
      const [inserted] = await tx
        .insert(spaces)
        .values(space)
        .onConflictDoNothing()
        .returning({ id: spaces.id });
      if (!inserted) continue;
      await tx
        .insert(spaceImages)
        .values({ spaceId: inserted.id, position: 0, url: image, altText });
      const links = amenitySlugs.flatMap((slug) => {
        const amenityId = amenityBySlug.get(slug);
        return amenityId ? [{ spaceId: inserted.id, amenityId }] : [];
      });
      if (links.length) await tx.insert(spaceAmenities).values(links);
    }
  });
}
