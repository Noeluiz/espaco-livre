import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import {
  amenities,
  spaceAmenities,
  spaceImages,
  spaces,
} from '../../server/db/schema';

const serra = '10000000-0000-4000-8000-000000000001';
const vale = '10000000-0000-4000-8000-000000000002';
const originalSerra = '20000000-0000-4000-8000-000000000001';
const originalJardim = '20000000-0000-4000-8000-000000000003';
const firstId = '20000000-0000-4000-8000-000000000005';
const covers = {
  araucarias: {
    ref: 'araucarias',
    alt: 'Casa de campo cercada por araucárias na serra',
  },
  quintal: {
    ref: 'quintal',
    alt: 'Pérgola branca com mesas em um jardim de Curitiba',
  },
  mirante: {
    ref: 'mirante-salao',
    alt: 'Salão de madeira com vista para as montanhas de Petrópolis',
  },
  jardim: {
    ref: 'jardim-salao',
    alt: 'Salão envidraçado aberto para um jardim',
  },
  ipe: {
    ref: 'ipe-privado',
    alt: 'Varanda e pátio sombreado por um ipê florido',
  },
};

type Sample = {
  name: string;
  slug: string;
  city: string;
  state: 'SP' | 'MG' | 'PR' | 'RJ';
  category: string;
  capacity: number;
  priceCents: number;
  point: [number, number] | null;
  description: string;
  photos: { ref: string; alt: string }[];
  features: string[];
  active?: boolean;
};
const sampleSpaces: Sample[] = [
  {
    name: 'Casa das Hortênsias',
    slug: 'casa-das-hortensias',
    city: 'Campos do Jordão',
    state: 'SP',
    category: 'Espaço para casamentos',
    capacity: 120,
    priceCents: 240000,
    point: [-227, -455],
    description:
      'Pavilhão envidraçado cercado por árvores, com jardim para cerimônias e recepções.',
    photos: [
      {
        ref: 'casamento',
        alt: 'Pavilhão de madeira e jardim preparado para uma cerimônia',
      },
    ],
    features: ['area-coberta', 'banheiros', 'estacionamento'],
  },
  {
    name: 'Sítio Boa Colheita',
    slug: 'sitio-boa-colheita',
    city: 'Atibaia',
    state: 'SP',
    category: 'Sítio',
    capacity: 65,
    priceCents: 79000,
    point: [-231, -466],
    description:
      'Casa de campo, pomar e caminhos de pedra para encontros em um ambiente rural.',
    photos: [
      {
        ref: 'sitio',
        alt: 'Casa de campo com telhado de cerâmica ao lado do pomar',
      },
    ],
    features: ['cozinha', 'estacionamento', 'banheiros'],
  },
  {
    name: 'Jardim do Cedro',
    slug: 'jardim-do-cedro',
    city: 'Itatiba',
    state: 'SP',
    category: 'Espaço ao ar livre',
    capacity: 80,
    priceCents: 68000,
    point: [-230, -468],
    description:
      'Gramado e pérgola para pequenas celebrações, refeições em grupo e encontros diurnos.',
    photos: [
      {
        ref: 'ar-livre',
        alt: 'Mesas compridas em uma pérgola rodeada de gramado',
      },
    ],
    features: ['area-coberta', 'banheiros'],
  },
  {
    name: 'Pavilhão Paulista',
    slug: 'pavilhao-paulista',
    city: 'São Paulo',
    state: 'SP',
    category: 'Espaço corporativo',
    capacity: 180,
    priceCents: 365000,
    point: [-235, -466],
    description:
      'Salão iluminado para palestras, encontros profissionais e lançamentos.',
    photos: [
      {
        ref: 'corporativo',
        alt: 'Salão envidraçado com cadeiras dispostas para uma palestra',
      },
    ],
    features: ['wifi', 'banheiros', 'acesso-sem-degraus'],
  },
  {
    name: 'Recanto das Araucárias',
    slug: 'recanto-das-araucarias',
    city: 'Monte Verde',
    state: 'MG',
    category: 'Sítio',
    capacity: 48,
    priceCents: 73000,
    point: [-229, -460],
    description:
      'Casa rural com pomar para almoços em grupo e encontros tranquilos na serra.',
    photos: [covers.araucarias],
    features: ['cozinha', 'banheiros'],
  },
  {
    name: 'Quintal do Sol',
    slug: 'quintal-do-sol',
    city: 'Curitiba',
    state: 'PR',
    category: 'Área de lazer',
    capacity: 90,
    priceCents: 92000,
    point: [-254, -493],
    description:
      'Jardim aberto e área coberta para festas diurnas e encontros ao ar livre.',
    photos: [covers.quintal],
    features: ['area-coberta', 'estacionamento'],
  },
  {
    name: 'Salão Mirante do Vale',
    slug: 'salao-mirante-do-vale',
    city: 'Petrópolis',
    state: 'RJ',
    category: 'Salão de festas',
    capacity: 105,
    priceCents: 170000,
    point: [-225, -432],
    description:
      'Salão de madeira com janelas voltadas para o jardim e espaço para recepções.',
    photos: [covers.mirante],
    features: ['cozinha', 'wifi', 'area-coberta'],
  },
  {
    name: 'Estúdio para Demonstração',
    slug: 'estudio-demonstracao-inativo',
    city: 'Belo Horizonte',
    state: 'MG',
    category: 'Espaço corporativo',
    capacity: 32,
    priceCents: 54000,
    point: null,
    description:
      'Ambiente em preparação para apresentações e pequenos encontros profissionais.',
    photos: [],
    features: ['wifi'],
    active: false,
  },
];

export async function seedPublicCatalog(db: Database) {
  await db.transaction(async (tx) => {
    const unchangedPhotos = [
      [
        3,
        'salao-vale',
        'Interior do salão com mesas e luz natural',
        covers.jardim,
      ],
      [4, 'chacara-serra', 'Piscina ao lado da varanda coberta', covers.ipe],
      [9, 'sitio', 'Casa rural em meio a árvores e gramado', covers.araucarias],
      [
        10,
        'ar-livre',
        'Área coberta com mesas e lanternas no jardim',
        covers.quintal,
      ],
      [
        11,
        'salao-vale',
        'Salão com mesas, luz natural e janelas voltadas para o jardim',
        covers.mirante,
      ],
    ] as const;
    for (const [index, ref, alt, replacement] of unchangedPhotos) {
      const spaceId =
        '20000000-0000-4000-8000-' + String(index).padStart(12, '0');
      await tx
        .update(spaceImages)
        .set({ url: 'demo:' + replacement.ref, altText: replacement.alt })
        .where(
          and(
            eq(spaceImages.spaceId, spaceId),
            eq(spaceImages.position, 0),
            eq(spaceImages.url, 'demo:' + ref),
            eq(spaceImages.altText, alt),
          ),
        );
    }
    await tx
      .update(spaces)
      .set({
        description:
          'Chácara demonstrativa com piscina, gramado e varanda coberta. A pérgola reúne mesas ao ar livre e a cozinha apoia encontros familiares e pequenas celebrações.',
        usageRules:
          'Respeite a capacidade máxima de 80 pessoas. A piscina requer supervisão de crianças. Combine previamente o horário de encerramento.',
      })
      .where(
        and(
          eq(spaces.id, originalSerra),
          eq(spaces.ownerId, serra),
          eq(spaces.description, 'Espaço fictício com área aberta.'),
          isNull(spaces.usageRules),
        ),
      );
    const dictionary = new Map(
      (
        await tx
          .select({ slug: amenities.slug, id: amenities.id })
          .from(amenities)
      ).map(({ slug, id }) => [slug, id]),
    );
    for (const [index, sample] of sampleSpaces.entries()) {
      const id =
        '20000000-0000-4000-8000-' + String(5 + index).padStart(12, '0');
      const [added] = await tx
        .insert(spaces)
        .values({
          id,
          ownerId: index < 3 ? serra : vale,
          name: sample.name,
          slug: sample.slug,
          city: sample.city,
          state: sample.state,
          category: sample.category,
          capacity: sample.capacity,
          priceCents: sample.priceCents,
          isActive: sample.active ?? true,
          description: sample.description + ' Espaço demonstrativo.',
          usageRules:
            'Respeite a capacidade informada e preserve as áreas comuns.',
          publicLatitude: sample.point?.[0] ?? null,
          publicLongitude: sample.point?.[1] ?? null,
        })
        .onConflictDoNothing()
        .returning({ id: spaces.id });
      if (!added) continue;
      if (sample.photos.length)
        await tx.insert(spaceImages).values(
          sample.photos.map(({ ref, alt }, position) => ({
            spaceId: id,
            url: 'demo:' + ref,
            altText: alt,
            position,
          })),
        );
      const links = sample.features.flatMap((slug) => {
        const amenityId = dictionary.get(slug);
        return amenityId ? [{ spaceId: id, amenityId }] : [];
      });
      if (links.length) await tx.insert(spaceAmenities).values(links);
      // Na primeira execução, complementa somente os exemplos fixos das etapas anteriores.
      if (id === firstId) {
        for (const [existing, latitude, longitude] of [
          [originalSerra, -229, -471],
          [originalJardim, -230, -470],
        ] as const) {
          await tx
            .update(spaces)
            .set({ publicLatitude: latitude, publicLongitude: longitude })
            .where(
              and(
                eq(spaces.id, existing),
                eq(spaces.ownerId, serra),
                isNull(spaces.publicLatitude),
              ),
            );
        }
        const pool = dictionary.get('piscina');
        if (pool)
          await tx
            .insert(spaceAmenities)
            .values({ spaceId: originalSerra, amenityId: pool })
            .onConflictDoNothing();
        await tx
          .insert(spaceImages)
          .values({
            id: '50000000-0000-4000-8000-000000000003',
            spaceId: originalSerra,
            url: 'demo:ar-livre',
            altText: 'Área verde com pérgola e mesas ao ar livre',
            position: 1,
          })
          .onConflictDoNothing();
      }
    }
  });
}
