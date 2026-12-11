'use client';

import { ArrowLeft, ArrowRight, Images, Maximize2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { CatalogPhoto } from './photo';

type Image = { url: string; alt: string; illustrative: boolean };

export function CatalogGallery({ photos }: { photos: Image[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const origin = useRef<HTMLButtonElement>(null);
  const multiple = photos.length > 1;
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
          'relative grid gap-1.5 sm:gap-2 ' +
          (multiple ? 'md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]' : '')
        }
      >
        <button
          type="button"
          aria-label="Ampliar foto principal"
          className="ui-focus group relative block min-w-0 rounded-ui-panel"
          onClick={(event) => show(0, event.currentTarget)}
        >
          <CatalogPhoto
            picture={photos[0]}
            eager
            priority
            sizes={
              multiple
                ? '(min-width: 1024px) 62vw, calc(100vw - 32px)'
                : '(min-width: 1440px) 1360px, calc(100vw - 32px)'
            }
            className={
              'rounded-ui-panel ' +
              (multiple
                ? 'aspect-[4/3] md:aspect-[16/9]'
                : 'aspect-[4/3] md:aspect-[16/7]')
            }
          />
          <span
            className="absolute right-3 bottom-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-ui-primary shadow-ui-panel group-hover:bg-ui-subtle"
            aria-hidden="true"
          >
            <Maximize2 className="size-4" />
            {!multiple && 'Ampliar foto'}
          </span>
        </button>
        {multiple && (
          <div
            className={
              'grid min-w-0 gap-1.5 sm:gap-2 ' +
              (photos.length === 2
                ? 'grid-cols-1'
                : photos.length === 3
                  ? 'grid-cols-2 md:grid-cols-1 md:grid-rows-2'
                  : 'grid-cols-2 md:grid-rows-2')
            }
          >
            {photos.slice(1, 5).map((photo, position) => (
              <button
                key={photo.url}
                type="button"
                aria-label={'Ampliar foto ' + (position + 2)}
                className="ui-focus group relative min-h-0 min-w-0 rounded-ui-panel"
                onClick={(event) => show(position + 1, event.currentTarget)}
              >
                <CatalogPhoto
                  picture={photo}
                  sizes="(min-width: 768px) 35vw, calc(100vw - 32px)"
                  className="aspect-[16/7] rounded-ui-panel group-hover:brightness-95 md:absolute md:inset-0 md:aspect-auto"
                />
              </button>
            ))}
          </div>
        )}
      </section>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {photos.some(({ illustrative }) => illustrative) && (
          <p className="text-xs text-ui-muted">
            Espaço de demonstração com imagens ilustrativas.
          </p>
        )}
        {multiple && (
          <Button
            variant="outline"
            size="sm"
            leadingIcon={<Images />}
            className="ml-auto"
            onClick={(event) => show(0, event.currentTarget)}
          >
            Ver todas as fotos ({photos.length})
          </Button>
        )}
      </div>
      <Dialog
        title="Fotos do espaço"
        description={'Imagem ' + (index + 1) + ' de ' + photos.length}
        open={open}
        size="wide"
        onKeyDown={(event) => {
          if (
            !multiple ||
            (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
          )
            return;
          event.preventDefault();
          move(event.key === 'ArrowRight' ? 1 : -1);
        }}
        onOpenChange={setOpen}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          origin.current?.focus();
        }}
      >
        <div>
          <CatalogPhoto
            picture={photos[index]}
            eager
            contain
            className="aspect-[4/3] max-h-[54dvh] rounded-ui-panel sm:aspect-auto sm:h-[min(54dvh,38rem)]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-sm text-ui-muted" aria-live="polite">
              {photos[index].alt}
            </p>
            {multiple && (
              <div className="ml-auto flex gap-2">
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
        </div>
      </Dialog>
    </>
  );
}
