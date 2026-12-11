'use client';

import { ArrowLeft, ArrowRight, Images, Maximize2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { CatalogPhoto } from './photo';

type Image = { url: string; alt: string };

export function CatalogGallery({ photos }: { photos: Image[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const origin = useRef<HTMLButtonElement>(null);
  if (!photos.length)
    return <CatalogPhoto picture={null} className="min-h-52 rounded-ui-hero" />;

  function show(position: number, button: HTMLButtonElement) {
    origin.current = button;
    setIndex(position);
    setOpen(true);
  }
  function move(step: number) {
    setIndex((current) => (current + step + photos.length) % photos.length);
  }

  return (
    <>
      <section
        aria-label="Galeria de fotos"
        className={
          'grid gap-2.5 overflow-hidden rounded-ui-hero ' +
          (photos.length > 1 ? 'md:grid-cols-[1.7fr_1fr]' : '')
        }
      >
        <button
          type="button"
          aria-label="Ampliar foto principal"
          className="ui-focus group relative block rounded-ui-panel"
          onClick={(event) => show(0, event.currentTarget)}
        >
          <CatalogPhoto
            picture={photos[0]}
            eager
            className={
              'rounded-ui-panel ' +
              (photos.length > 1
                ? 'aspect-[16/9] md:aspect-[16/10]'
                : 'aspect-[16/9] md:aspect-[16/6]')
            }
          />
          <span className="absolute top-3 right-3 grid size-ui-target place-items-center rounded-full bg-white text-ui-primary shadow-ui-panel group-hover:bg-ui-subtle">
            <Maximize2 className="size-4" aria-hidden="true" />
          </span>
        </button>
        {photos.length > 1 && (
          <div
            className={
              'grid min-w-0 grid-cols-2 gap-2.5 ' +
              (photos.length === 2 ? 'md:grid-cols-1' : 'md:grid-rows-2')
            }
          >
            {photos.slice(1, 5).map((photo, position) => (
              <button
                key={photo.url}
                type="button"
                aria-label={'Ampliar foto ' + (position + 2)}
                className="ui-focus relative min-h-0 rounded-ui-panel"
                onClick={(event) => show(position + 1, event.currentTarget)}
              >
                <CatalogPhoto
                  picture={photo}
                  className="aspect-[16/10] rounded-ui-panel md:absolute md:inset-0 md:aspect-auto"
                />
              </button>
            ))}
          </div>
        )}
      </section>
      <div className="mt-3 flex justify-end">
        <Button
          variant="outline"
          size="sm"
          leadingIcon={<Images />}
          onClick={(event) => show(0, event.currentTarget)}
        >
          {photos.length > 1 ? 'Ver todas as fotos' : 'Ver foto'}
        </Button>
      </div>
      <Dialog
        title="Fotos do espaço"
        description={'Imagem ' + (index + 1) + ' de ' + photos.length}
        open={open}
        onOpenChange={setOpen}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          origin.current?.focus();
        }}
      >
        <div
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              move(-1);
            }
            if (event.key === 'ArrowRight') {
              event.preventDefault();
              move(1);
            }
          }}
        >
          <CatalogPhoto
            picture={photos[index]}
            eager
            contain
            className="aspect-[4/3] rounded-ui-panel"
          />
          <p className="mt-3 text-sm text-ui-muted" aria-live="polite">
            {photos[index].alt}
          </p>
          {photos.length > 1 && (
            <div className="mt-3 flex justify-between gap-2">
              <IconButton
                icon={<ArrowLeft />}
                label="Foto anterior"
                variant="outline"
                onClick={() => move(-1)}
              />
              <IconButton
                icon={<ArrowRight />}
                label="Próxima foto"
                variant="outline"
                onClick={() => move(1)}
              />
            </div>
          )}
        </div>
      </Dialog>
    </>
  );
}
