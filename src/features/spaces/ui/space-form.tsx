'use client';

import {
  ArrowLeft,
  Check,
  Images,
  Info,
  MapPin,
  Settings2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import '@/lib/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose } from '@/components/ui/dialog';
import { Alert, Badge } from '@/components/ui/feedback';
import { Checkbox, Input, Label, Select, Textarea } from '@/components/ui/form';
import { Card } from '@/components/ui/layout';
import { PrivacyLink } from '@/features/legal/ui/privacy-link';
import type { MapLocationDraft } from '../map-location';
import {
  spaceId,
  spaceInput,
  spaceListPath,
  spaceWritePath,
  states,
  type SpaceDraft,
  type SpaceErrors,
  type SpaceField,
} from '../schema';
import { GalleryEditor, type GalleryImage } from './gallery-editor';
import { SpaceLink } from './space-links';

type Values = Omit<
  SpaceDraft,
  'images' | 'revision' | 'state' | 'mapLocation'
> & {
  state: string;
};
type TextField = Exclude<keyof Values, 'isActive' | 'amenityIds' | 'state'>;
const empty: Values = {
  name: '',
  description: '',
  category: '',
  address: '',
  city: '',
  state: '',
  capacity: '',
  price: '',
  usageRules: '',
  isActive: false,
  amenityIds: [],
};

export type SpaceFormInitial = {
  mapLocation?: MapLocationDraft;
  id: string;
  revision: string;
  values: Values;
  images: GalleryImage[];
};

function FormHeading({
  icon,
  children,
  description,
}: {
  icon: ReactNode;
  children: ReactNode;
  description?: string;
}) {
  return (
    <header className="flex items-start gap-3 border-b border-ui-border pb-3">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-ui-control bg-ui-subtle text-ui-primary [&_svg]:size-5"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h2 className="text-lg leading-tight font-bold">{children}</h2>
        {description && (
          <p className="mt-1 text-sm leading-6 text-ui-muted">{description}</p>
        )}
      </div>
    </header>
  );
}

export function SpaceForm({
  initial,
  amenities,
}: {
  initial?: SpaceFormInitial;
  amenities: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial?.values ?? empty);
  const [location, setLocation] = useState<MapLocationDraft>(
    initial?.mapLocation ?? { enabled: false, latitude: '', longitude: '' },
  );
  const [images, setImages] = useState(initial?.images ?? []);
  const [problem, setProblem] = useState<{
    message: string;
    fields?: SpaceErrors;
  }>();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const submission = useRef(false);
  const creationKey = useRef<string | null>(null);
  const errorBox = useRef<HTMLDivElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (problem) errorBox.current?.focus();
  }, [problem]);

  function draft() {
    return {
      ...values,
      mapLocation: location,
      revision: initial?.revision ?? null,
      images: images.map(({ file, id, altText }) => ({
        kind: file ? 'upload' : 'stored',
        id,
        altText,
      })),
    };
  }

  async function persist() {
    if (submission.current) return;
    submission.current = true;
    setProblem(undefined);
    setConfirming(false);
    setPending(true);
    let navigated = false;
    try {
      const body = new FormData();
      body.set('space', JSON.stringify(draft()));
      for (const image of images) {
        if (image.file) body.set('image:' + image.id, image.file);
      }
      const url = initial ? spaceWritePath + '/' + initial.id : spaceWritePath;
      if (!initial) creationKey.current ??= crypto.randomUUID();
      const response = await fetch(url, {
        method: initial ? 'PATCH' : 'POST',
        body,
        headers: creationKey.current
          ? { 'Idempotency-Key': creationKey.current }
          : undefined,
      });
      if (response.status === 401) {
        navigated = true;
        router.replace('/login');
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        setProblem(
          typeof result.message === 'string'
            ? result
            : { message: 'Não foi possível salvar o espaço.' },
        );
        return;
      }
      if (!spaceId.safeParse(result.id).success)
        throw new Error('Resposta inválida');
      navigated = true;
      router.replace(
        spaceListPath + '?salvo=' + (initial ? 'edicao' : 'cadastro'),
      );
      router.refresh();
      return;
    } catch {
      setProblem({
        message:
          'Não foi possível confirmar o salvamento. Confira a lista antes de tentar novamente.',
      });
    } finally {
      if (!navigated) {
        setPending(false);
        submission.current = false;
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = spaceInput.safeParse(draft());
    if (!parsed.success) {
      setProblem({
        message: 'Revise os campos indicados.',
        fields: z.flattenError(parsed.error).fieldErrors,
      });
      return;
    }
    if (values.isActive !== (initial?.values.isActive ?? false))
      setConfirming(true);
    else void persist();
  }

  function errors(name: SpaceField) {
    const message = problem?.fields?.[name]?.[0];
    return (
      message && (
        <p id={'error-' + name} className="text-sm font-medium text-ui-danger">
          {message}
        </p>
      )
    );
  }

  function textBox(
    name: TextField,
    label: string,
    props: {
      required?: boolean;
      maxLength: number;
      placeholder?: string;
      inputMode?: 'numeric' | 'decimal';
      multiline?: boolean;
    },
  ) {
    const { multiline, ...attributes } = props;
    const Field = multiline ? Textarea : Input;
    const invalid = Boolean(problem?.fields?.[name]?.length);
    return (
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={'space-' + name}>{label}</Label>
        <Field
          id={'space-' + name}
          {...attributes}
          value={values[name]}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'error-' + name : undefined}
          onChange={(event) =>
            setValues((previous) => ({
              ...previous,
              [name]: event.target.value,
            }))
          }
        />
        {errors(name)}
      </div>
    );
  }

  return (
    <>
      <form onSubmit={submit} noValidate aria-busy={pending} className="mt-6">
        {problem && (
          <Alert
            ref={errorBox}
            tabIndex={-1}
            tone="danger"
            title={problem.message}
            announce
            className="mb-4"
          >
            {problem.fields &&
              Object.keys(problem.fields).length > 0 &&
              'Use Tab para percorrer o formulário e revisar as mensagens.'}
          </Alert>
        )}
        <fieldset
          disabled={pending}
          className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(17rem,1fr)]"
        >
          <div className="grid min-w-0 gap-5">
            <Card className="border-t-4 !border-t-ui-primary">
              <FormHeading
                icon={<Info />}
                description="Identificação, diária e capacidade do local para o catálogo."
              >
                Informações do espaço
              </FormHeading>
              <div className="mt-5 grid gap-4">
                {textBox('name', 'Nome do espaço', {
                  maxLength: 120,
                  required: true,
                  placeholder: 'Ex.: Chácara Horizonte',
                })}
                {textBox('category', 'Categoria (opcional)', {
                  maxLength: 70,
                  placeholder: 'Ex.: Chácara ou salão de festas',
                })}
                <div className="grid gap-4 sm:grid-cols-2">
                  {textBox('capacity', 'Capacidade máxima', {
                    maxLength: 10,
                    required: true,
                    inputMode: 'numeric',
                    placeholder: 'Ex.: 80',
                  })}
                  {textBox('price', 'Preço por diária (R$)', {
                    maxLength: 15,
                    required: true,
                    inputMode: 'decimal',
                    placeholder: 'Ex.: 650,00',
                  })}
                </div>
                {textBox('description', 'Descrição', {
                  maxLength: 3000,
                  required: true,
                  multiline: true,
                  placeholder: 'Descreva o espaço e seus diferenciais.',
                })}
              </div>
            </Card>
            <Card>
              <FormHeading icon={<MapPin />}>Localização</FormHeading>
              <div className="mt-5 grid gap-4">
                {textBox('address', 'Endereço (opcional)', {
                  maxLength: 220,
                  placeholder: 'Logradouro, número e bairro',
                })}
                <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                  {textBox('city', 'Cidade', {
                    maxLength: 100,
                    required: true,
                    placeholder: 'Ex.: Campinas',
                  })}
                  <div className="grid gap-1.5">
                    <Label htmlFor="space-state">Estado</Label>
                    <Select
                      id="space-state"
                      required
                      value={values.state}
                      aria-invalid={
                        Boolean(problem?.fields?.state) || undefined
                      }
                      aria-describedby={
                        problem?.fields?.state ? 'error-state' : undefined
                      }
                      onChange={(event) =>
                        setValues((previous) => ({
                          ...previous,
                          state: event.target.value,
                        }))
                      }
                    >
                      <option value="">Selecione</option>
                      {states.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </Select>
                    {errors('state')}
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <FormHeading
                icon={<MapPin />}
                description="A cidade e a UF aparecem no catálogo. O endereço cadastrado fica restrito ao painel."
              >
                Localização no mapa
              </FormHeading>
              <Label className="mt-4 flex min-h-ui-target cursor-pointer items-center gap-3">
                <Checkbox
                  id="space-map-visible"
                  checked={location.enabled}
                  onChange={(event) =>
                    setLocation({ ...location, enabled: event.target.checked })
                  }
                />
                Mostrar área aproximada no mapa público
              </Label>
              {location.enabled && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <p
                    id="approximate-point-help"
                    className="text-sm text-ui-muted sm:col-span-2"
                  >
                    Use uma referência da região. O servidor arredonda os dois
                    valores para uma grade de 0,1°.
                  </p>
                  <div className="grid gap-1.5">
                    <Label htmlFor="space-latitude">Latitude aproximada</Label>
                    <Input
                      id="space-latitude"
                      value={location.latitude}
                      onChange={(event) =>
                        setLocation({
                          ...location,
                          latitude: event.target.value,
                        })
                      }
                      inputMode="decimal"
                      maxLength={16}
                      placeholder="Ex.: -22,9"
                      required
                      aria-invalid={
                        Boolean(problem?.fields?.mapLocation) || undefined
                      }
                      aria-describedby={
                        problem?.fields?.mapLocation
                          ? 'approximate-point-help error-mapLocation'
                          : 'approximate-point-help'
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="space-longitude">
                      Longitude aproximada
                    </Label>
                    <Input
                      id="space-longitude"
                      value={location.longitude}
                      onChange={(event) =>
                        setLocation({
                          ...location,
                          longitude: event.target.value,
                        })
                      }
                      inputMode="decimal"
                      maxLength={16}
                      placeholder="Ex.: -47,1"
                      required
                      aria-invalid={
                        Boolean(problem?.fields?.mapLocation) || undefined
                      }
                      aria-describedby={
                        problem?.fields?.mapLocation
                          ? 'approximate-point-help error-mapLocation'
                          : 'approximate-point-help'
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">{errors('mapLocation')}</div>
                </div>
              )}
            </Card>
            <Card>
              <FormHeading
                icon={<Images />}
                description="A primeira foto será a capa. Reordene as imagens antes de salvar."
              >
                Fotos do espaço
              </FormHeading>
              <div
                aria-describedby={
                  problem?.fields?.images ? 'error-images' : undefined
                }
              >
                <GalleryEditor
                  images={images}
                  onChange={setImages}
                  onError={(message) => setProblem({ message })}
                />
                {errors('images')}
              </div>
            </Card>
          </div>
          <div className="grid min-w-0 gap-5">
            <Card tone="muted">
              <FormHeading icon={<Settings2 />}>Visibilidade</FormHeading>
              <Badge
                tone={values.isActive ? 'success' : 'neutral'}
                dot
                className="mt-4"
              >
                {values.isActive ? 'Ativo' : 'Inativo'}
              </Badge>
              <Label className="mt-3 flex min-h-ui-target cursor-pointer items-center gap-3">
                <Checkbox
                  id="space-active"
                  checked={values.isActive}
                  onChange={(event) =>
                    setValues((previous) => ({
                      ...previous,
                      isActive: event.target.checked,
                    }))
                  }
                />
                Espaço ativo
              </Label>
              <p className="text-sm leading-5 text-ui-muted">
                Espaços ativos aparecem no catálogo. Desativar preserva os dados
                e as reservas existentes.
              </p>
            </Card>
            <Card>
              <fieldset>
                <legend className="text-lg font-bold">Comodidades</legend>
                <div className="mt-2 grid grid-cols-1 gap-x-3 divide-y divide-ui-border min-[360px]:grid-cols-2 min-[360px]:divide-y-0 xl:grid-cols-1 xl:divide-y">
                  {amenities.map(({ id, name }) => (
                    <Label
                      key={id}
                      className="flex min-h-ui-target cursor-pointer items-center gap-2.5"
                    >
                      <Checkbox
                        id={'space-amenity-' + id}
                        checked={values.amenityIds.includes(id)}
                        onChange={(event) =>
                          setValues((previous) => ({
                            ...previous,
                            amenityIds: event.target.checked
                              ? [...previous.amenityIds, id]
                              : previous.amenityIds.filter(
                                  (current) => current !== id,
                                ),
                          }))
                        }
                      />
                      {name}
                    </Label>
                  ))}
                </div>
                {amenities.length === 0 && (
                  <p className="mt-2 text-sm text-ui-muted">
                    Nenhuma comodidade cadastrada.
                  </p>
                )}
                {errors('amenityIds')}
              </fieldset>
            </Card>
            <Card>
              {textBox('usageRules', 'Regras de utilização (opcional)', {
                maxLength: 3000,
                multiline: true,
                placeholder: 'Ex.: horário de som e orientações de limpeza.',
              })}
            </Card>
          </div>
        </fieldset>
        <p className="mt-4 text-sm leading-6 text-ui-muted">
          Ao publicar, use fotos autorizadas e descrições sem dados pessoais de
          terceiros. O endereço cadastrado fica no painel. Consulte a{' '}
          <PrivacyLink />.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2 rounded-ui-panel border border-ui-border bg-ui-surface p-3 sm:p-4">
          <SpaceLink href={spaceListPath} kind="text">
            <ArrowLeft aria-hidden="true" className="size-4" /> Voltar à lista
          </SpaceLink>
          <Button
            ref={saveButton}
            type="submit"
            loading={pending}
            leadingIcon={<Check />}
          >
            {pending
              ? 'Salvando…'
              : initial
                ? 'Salvar alterações'
                : 'Cadastrar espaço'}
          </Button>
        </div>
      </form>
      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          saveButton.current?.focus();
        }}
        title={
          values.isActive ? 'Ativar este espaço?' : 'Desativar este espaço?'
        }
        description={
          values.isActive
            ? 'O catálogo mostrará os dados do espaço, as fotos e o ponto aproximado que você autorizar. O endereço cadastrado continua privado.'
            : 'O espaço e suas fotos sairão do catálogo. As reservas e o histórico serão preservados.'
        }
        actions={
          <>
            <DialogClose>
              <Button variant="outline">Continuar editando</Button>
            </DialogClose>
            <Button onClick={persist}>
              {values.isActive ? 'Ativar e salvar' : 'Desativar e salvar'}
            </Button>
          </>
        }
      />
    </>
  );
}
