import sharp from 'sharp';
import type { SpaceImageStorage } from '../spaces/storage';
import { photoPreviewWidths } from './photo-sizes';

type Width = (typeof photoPreviewWidths)[number];
const capacity = 32;
const previews = new Map<string, Promise<Buffer | null>>();

export function previewWidth(value: string | null): Width | null {
  return photoPreviewWidths.find((width) => String(width) === value) ?? null;
}

export function readPublicPhoto(
  storage: SpaceImageStorage,
  reference: string,
  width: Width | null,
) {
  if (width === null) return storage.read(reference);

  const key = reference + ':' + width;
  const existing = previews.get(key);
  if (existing) {
    previews.delete(key);
    previews.set(key, existing);
    return existing;
  }
  const pending = storage
    .read(reference)
    .then(async (bytes) =>
      bytes
        ? sharp(bytes, { limitInputPixels: 20_000_000 })
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 78 })
            .toBuffer()
        : null,
    );
  previews.set(key, pending);
  if (previews.size > capacity) previews.delete(previews.keys().next().value!);
  function forget() {
    if (previews.get(key) === pending) previews.delete(key);
  }
  void pending.then((bytes) => {
    if (!bytes) forget();
  }, forget);
  return pending;
}
