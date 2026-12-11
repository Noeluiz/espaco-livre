'use client';

import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/feedback';
import { Input, Label } from '@/components/ui/form';
import { imageMaxBytes, imageMimeTypes, imagesPerSpace } from '../schema';
import { SpaceCover } from './cover';

export type GalleryImage = {
  id: string;
  altText: string;
  preview?: string;
  file?: File;
};

export function GalleryEditor({
  images,
  onChange,
  onError,
}: {
  images: GalleryImage[];
  onChange: (images: GalleryImage[]) => void;
  onError: (message: string) => void;
}) {
  const urls = useRef(new Set<string>());
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const created = urls.current;
    return () => {
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, []);

  function add(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (images.length + selected.length > imagesPerSpace) {
      onError('Adicione até seis imagens por espaço.');
      return;
    }
    if (
      selected.some(
        (file) =>
          !imageMimeTypes.includes(file.type) ||
          !file.size ||
          file.size > imageMaxBytes,
      )
    ) {
      onError('Escolha imagens JPEG, PNG ou WebP de até 4 MB cada.');
      return;
    }
    onChange([
      ...images,
      ...selected.map((file) => {
        const preview = URL.createObjectURL(file);
        urls.current.add(preview);
        return { id: crypto.randomUUID(), preview, file, altText: '' };
      }),
    ]);
  }

  function move(from: number, to: number) {
    const sorted = [...images];
    const [image] = sorted.splice(from, 1);
    sorted.splice(to, 0, image);
    onChange(sorted);
  }

  function remove(image: GalleryImage) {
    if (image.file && image.preview && urls.current.delete(image.preview))
      URL.revokeObjectURL(image.preview);
    onChange(images.filter(({ id }) => id !== image.id));
  }

  return (
    <div className="mt-4 grid gap-4">
      <div className="rounded-ui-control border border-dashed border-ui-control bg-ui-subtle p-4">
        <Button
          variant="outline"
          size="sm"
          leadingIcon={<ImagePlus />}
          aria-describedby="upload-help"
          disabled={images.length >= imagesPerSpace}
          onClick={() => picker.current?.click()}
        >
          Adicionar imagens
        </Button>
        <p id="upload-help" className="mt-2 text-sm text-ui-muted">
          Até {imagesPerSpace} fotos em JPEG, PNG ou WebP, com até 4 MB por
          arquivo.
        </p>
        <input
          hidden
          id="managed-space-gallery-picker"
          ref={picker}
          type="file"
          accept={imageMimeTypes.join(',')}
          multiple
          disabled={images.length >= imagesPerSpace}
          onChange={(event) => {
            add(event.currentTarget.files);
            event.currentTarget.value = '';
          }}
        />
      </div>
      {images.length > 0 && (
        <ol aria-label="Ordem das imagens" className="grid gap-3">
          {images.map((image, position) => (
            <li
              key={image.id}
              className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3 rounded-ui-control border border-ui-border bg-ui-canvas p-3 sm:grid-cols-[6rem_minmax(0,1fr)] 2xl:grid-cols-[6rem_minmax(0,1fr)_auto]"
            >
              <SpaceCover
                url={image.preview}
                alt={image.altText || 'Prévia da imagem ' + (position + 1)}
                className="h-16 w-full sm:h-19"
              />
              <div className="grid min-w-0 gap-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <Label htmlFor={'image-alt-' + image.id}>
                    Descrição da imagem {position + 1}
                  </Label>
                  {position === 0 && <Badge tone="success">Capa</Badge>}
                </div>
                <Input
                  id={'image-alt-' + image.id}
                  value={image.altText}
                  maxLength={160}
                  required
                  placeholder="Ex.: piscina e varanda"
                  onChange={(event) =>
                    onChange(
                      images.map((row) =>
                        row.id === image.id
                          ? { ...row, altText: event.target.value }
                          : row,
                      ),
                    )
                  }
                />
              </div>
              <div className="col-span-2 flex flex-wrap items-center justify-end gap-1 2xl:col-span-1 2xl:self-center">
                <IconButton
                  label={'Definir imagem ' + (position + 1) + ' como capa'}
                  icon={<Star />}
                  size="sm"
                  disabled={position === 0}
                  onClick={() => move(position, 0)}
                />
                <IconButton
                  label={'Subir imagem ' + (position + 1)}
                  icon={<ArrowUp />}
                  size="sm"
                  disabled={position === 0}
                  onClick={() => move(position, position - 1)}
                />
                <IconButton
                  label={'Descer imagem ' + (position + 1)}
                  icon={<ArrowDown />}
                  size="sm"
                  disabled={position === images.length - 1}
                  onClick={() => move(position, position + 1)}
                />
                <IconButton
                  label={'Remover imagem ' + (position + 1)}
                  icon={<Trash2 />}
                  size="sm"
                  onClick={() => remove(image)}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
