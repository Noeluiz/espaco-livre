import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile, unlink } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import sharp from 'sharp';
import { SpaceIssue } from './errors';
import { imageMaxBytes } from './schema';

export interface SpaceImageStorage {
  put(bytes: Buffer): Promise<string>;
  read(reference: string): Promise<Buffer | null>;
  remove(reference: string): Promise<void>;
}

const localReference =
  /^local:([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const demoReference =
  /^demo:(chacara-serra|salao-vale|sitio|casamento|corporativo|ar-livre|jardim-salao|mirante-salao|araucarias|quintal|ipe-privado)$/;
const fixtureDirectory = resolve('src/features/spaces/demo');

export function canShowSpaceImage(reference: string) {
  return localReference.test(reference) || demoReference.test(reference);
}

const missing = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'ENOENT';

export function localImageStorage(directory: string): SpaceImageStorage {
  const localFile = (reference: string) => {
    const id = localReference.exec(reference)?.[1];
    return id ? join(directory, id + '.webp') : null;
  };
  return {
    async put(bytes) {
      const reference = 'local:' + randomUUID();
      const path = localFile(reference)!;
      await mkdir(directory, { recursive: true });
      const file = await open(path, 'wx', 0o600);
      try {
        try {
          await file.writeFile(bytes);
          await file.sync();
        } finally {
          await file.close();
        }
      } catch (error) {
        await unlink(path).catch(() => undefined);
        throw error;
      }
      return reference;
    },
    async read(reference) {
      const demo = demoReference.exec(reference)?.[1];
      const path = demo
        ? join(fixtureDirectory, demo + '.webp')
        : localFile(reference);
      if (!path) return null;
      try {
        return await readFile(path);
      } catch (error) {
        if (missing(error)) return null;
        throw error;
      }
    },
    async remove(reference) {
      const path = localFile(reference);
      if (!path) return;
      try {
        await unlink(path);
      } catch (error) {
        if (!missing(error)) throw error;
      }
    },
  };
}

export function imageStorage() {
  if (process.env.NODE_ENV === 'production') {
    const directory = process.env.SPACE_IMAGE_DIRECTORY;
    if (!directory || !isAbsolute(directory) || process.env.SPACE_IMAGE_SCOPE)
      throw new Error(
        'Use SPACE_IMAGE_DIRECTORY absoluto e dedicado à produção.',
      );
    return localImageStorage(resolve(directory));
  }
  const scope = process.env.SPACE_IMAGE_SCOPE ?? 'development';
  if (!/^(development|test-[a-f0-9]{32})$/.test(scope))
    throw new Error('Escopo inválido para o armazenamento de imagens.');
  return localImageStorage(resolve('.local/space-images', scope));
}

function detectedFormat(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])))
    return 'jpeg';
  if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return 'png';
  if (
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'webp';
  return null;
}

export async function normalizeSpaceImage(file: File) {
  if (file.size > imageMaxBytes)
    throw new SpaceIssue(413, 'Cada imagem deve ter até 4 MB.');
  const bytes = Buffer.from(await file.arrayBuffer());
  const format = detectedFormat(bytes);
  if (!format || file.type !== 'image/' + format)
    throw new SpaceIssue(400, 'Use imagens JPEG, PNG ou WebP válidas.');
  try {
    const pipeline = sharp(bytes, {
      failOn: 'warning',
      limitInputPixels: 20_000_000,
    });
    const metadata = await pipeline.metadata();
    if (metadata.format !== format || (metadata.pages ?? 1) > 1)
      throw new Error('Formato inválido');
    return await pipeline
      .autoOrient()
      .resize({
        width: 1600,
        height: 1600,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new SpaceIssue(
      400,
      'Não foi possível processar a imagem. Confira o arquivo e o limite de 20 megapixels.',
    );
  }
}
