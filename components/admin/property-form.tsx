'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, GripVertical, X } from 'lucide-react';
import { toast } from 'sonner';
import { saveProperty } from '@/actions/admin-properties';
import { propertyFieldError, propertyOptions, propertySchema, type PropertyInput } from '@/lib/validations/property';
import { EnergyBadge } from '@/components/properties/energy-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Property, PropertyImage } from '@/types/database';

type Field = {
  key: keyof PropertyInput;
  label: string;
  kind?: 'number' | 'integer' | 'textarea' | 'checkbox';
};

const steps: { title: string; fields: Field[] }[] = [
  { title: 'Precio y operación', fields: [
    { key: 'price', label: 'Precio (€)' },
    { key: 'price_period', label: 'Periodicidad' },
    { key: 'transaction_type', label: 'Tipo de operación' },
  ] },
  { title: 'Información principal', fields: [
    { key: 'bedrooms', label: 'Dormitorios', kind: 'integer' },
    { key: 'bathrooms', label: 'Baños', kind: 'integer' },
    { key: 'surface', label: 'Superficie (m²)', kind: 'number' },
    { key: 'floor', label: 'Planta', kind: 'integer' },
    { key: 'title', label: 'Título' },
    { key: 'description', label: 'Descripción', kind: 'textarea' },
  ] },
  { title: 'Características', fields: [
    { key: 'property_type', label: 'Tipo de inmueble' },
    { key: 'availability', label: 'Disponibilidad' },
    { key: 'rental_type', label: 'Tipo de alquiler' },
    { key: 'hot_water', label: 'Agua caliente' },
    { key: 'condition', label: 'Estado del inmueble' },
    { key: 'building_age', label: 'Antigüedad del edificio' },
    { key: 'elevator', label: 'Ascensor', kind: 'checkbox' },
    { key: 'furnished', label: 'Amueblado', kind: 'checkbox' },
    { key: 'energy_class', label: 'Clase energética' },
    { key: 'emissions', label: 'Emisiones (kg CO₂/m²/año)', kind: 'number' },
  ] },
  { title: 'Ubicación', fields: [
    { key: 'address', label: 'Dirección' },
    { key: 'district', label: 'Barrio' },
    { key: 'sub_district', label: 'Subbarrio' },
    { key: 'city', label: 'Municipio / ciudad' },
  ] },
  { title: 'Fotos del inmueble', fields: [] },
];

type Photo = { id: string; preview: string; file?: File; uploaded?: boolean };
type FormValues = Partial<Record<keyof PropertyInput, string | boolean | number>>;
const draftKey = 'casavivienda:new-property-draft';
const priceFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' });
const fileTypes = ['image/jpeg', 'image/png', 'image/webp'];

function uploadPhoto(propertyId: string, photo: Photo, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const params = new URLSearchParams({ property: propertyId, photo: photo.id });
    xhr.open('POST', `/api/admin/property-photos?${params}`);
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.min(99, Math.round(event.loaded / event.total * 100)));
    };
    const fail = () => reject(new Error(`No se pudo subir «${photo.file?.name}».`));
    xhr.onload = () => xhr.status === 204 ? resolve() : fail();
    xhr.onerror = fail;
    xhr.ontimeout = fail;
    xhr.send(photo.file);
  });
}

export function PropertyForm({ property, initialPhotos = [] }: {
  property?: Property;
  initialPhotos?: PropertyImage[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(() => {
    const entries = steps.flatMap(({ fields }) => fields).flatMap(({ key }) => {
      const value = property?.[key];
      const options = propertyOptions[key as keyof typeof propertyOptions];
      if (value == null || (options && !options.some(([option]) => option === value))) return [];
      return [[key, key === 'price' && typeof value === 'number' ? priceFormat.format(value) : value]];
    });
    return Object.fromEntries(entries);
  });
  const [ready, setReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftStorageFailed, setDraftStorageFailed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<Photo[]>(() => [...initialPhotos].sort((a, b) => a.position - b.position)
    .map(({ id, url }) => ({ id, preview: url })));
  const [mainId, setMainId] = useState(initialPhotos.find((photo) => photo.is_main)?.id ?? null);
  const coverId = mainId ?? photos[0]?.id;
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [working, setWorking] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const focusStep = useRef(false);
  const previews = useRef(new Set<string>());
  const dragged = useRef<number | null>(null);
  const saving = useRef(false);
  const listingId = useRef(property?.id);
  const lastStep = steps.length - 1;

  useEffect(() => {
    if (!property) {
      try {
        const stored = sessionStorage.getItem(draftKey);
        if (stored) {
          const draft = JSON.parse(stored) as { values: FormValues; step: number };
          setValues(draft.values);
          setStep(Number.isInteger(draft.step) && draft.step >= 0 && draft.step <= lastStep ? draft.step : 0);
          setDraftRestored(true);
        }
      } catch {
        setDraftStorageFailed(true);
      }
    }
    setReady(true);
  }, [property, lastStep]);

  const hasUnsavedFiles = photos.some(({ file }) => Boolean(file));
  useEffect(() => {
    if (!hasUnsavedFiles && !draftStorageFailed) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [hasUnsavedFiles, draftStorageFailed]);

  useEffect(() => {
    function preventOpeningDroppedFiles(event: DragEvent) {
      if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
    }
    window.addEventListener('dragover', preventOpeningDroppedFiles);
    window.addEventListener('drop', preventOpeningDroppedFiles);
    return () => {
      window.removeEventListener('dragover', preventOpeningDroppedFiles);
      window.removeEventListener('drop', preventOpeningDroppedFiles);
    };
  }, []);

  useEffect(() => {
    if (focusStep.current) {
      stepHeading.current?.focus();
      focusStep.current = false;
    }
  }, [step]);

  useEffect(() => {
    const objectUrls = previews.current;
    return () => { objectUrls.forEach((url) => URL.revokeObjectURL(url)); };
  }, []);

  function storeDraft(nextValues: FormValues, nextStep: number) {
    if (property) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ values: nextValues, step: nextStep }));
      setDraftStorageFailed(false);
    } catch {
      setDraftStorageFailed(true);
    }
  }

  function changeStep(index: number) {
    if (saving.current || index === step || index < 0 || index > lastStep) return;
    focusStep.current = true;
    storeDraft(values, index);
    setStep(index);
  }

  function setField(key: keyof PropertyInput, value: string | boolean) {
    const nextValues = { ...values, [key]: value };
    storeDraft(nextValues, step);
    setValues(nextValues);
    setErrors((current) => ({ ...current, [key]: '' }));
  }

  function addFiles(files: FileList | null) {
    if (!files || saving.current) return;
    const added: Photo[] = [];
    for (const file of Array.from(files)) {
      const validFormat = fileTypes.includes(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name));
      if (!validFormat || file.size === 0 || file.size > 10 * 1024 * 1024) {
        toast.error(`«${file.name}» debe ser una imagen JPG, PNG o WEBP de 10 MB como máximo.`);
        continue;
      }
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      added.push({ id: crypto.randomUUID(), preview, file });
    }
    if (!added.length) return;
    if (!mainId) setMainId(photos[0]?.id ?? added[0].id);
    setPhotos((current) => [...current, ...added]);
  }

  function movePhoto(from: number, to: number) {
    if (saving.current || from === to || to < 0 || to >= photos.length) return;
    setMainId(coverId ?? null);
    setPhotos((current) => {
      const reordered = [...current];
      const [photo] = reordered.splice(from, 1);
      reordered.splice(to, 0, photo);
      return reordered;
    });
  }

  function removePhoto(photo: Photo) {
    if (saving.current) return;
    const remaining = photos.filter(({ id }) => id !== photo.id);
    if (photo.id === coverId) setMainId(remaining[0]?.id ?? null);
    if (previews.current.delete(photo.preview)) URL.revokeObjectURL(photo.preview);
    setPhotos(remaining);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || step < lastStep) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const publish = submitter?.value === 'publish';
    const parsed = propertySchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = Object.fromEntries(parsed.error.issues.map(({ path }) => [path[0], propertyFieldError]));
      setErrors(fieldErrors);
      changeStep(steps.findIndex(({ fields }) => fields.some(({ key }) => fieldErrors[key])));
      return;
    }

    saving.current = true;
    setWorking(true);
    try {
      const id = listingId.current ?? crypto.randomUUID();
      listingId.current = id;
      const orderedPhotos = [];
      for (const photo of photos) {
        if (photo.file && !photo.uploaded) {
          setProgress((current) => ({ ...current, [photo.id]: 0 }));
          await uploadPhoto(id, photo, (percent) => {
            setProgress((current) => ({ ...current, [photo.id]: percent }));
          });
          setProgress((current) => ({ ...current, [photo.id]: 100 }));
          setPhotos((current) => current.map((item) => item.id === photo.id ? { ...item, uploaded: true } : item));
        }
        orderedPhotos.push({ id: photo.id, uploaded: Boolean(photo.file) });
      }
      const result = await saveProperty(parsed.data, { id, revision: property?.updated_at ?? null, publish, photos: orderedPhotos, mainId: coverId ?? null });
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      if (!property) {
        try {
          sessionStorage.removeItem(draftKey);
        } catch {
          // Browser storage may be unavailable even though the listing was saved.
        }
      }
      toast.success(result.message);
      router.push('/admin/appartements');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el anuncio.');
    } finally {
      saving.current = false;
      setWorking(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-busy={working} className="rounded-2xl border border-ink-100 bg-white p-4 sm:p-6">
      {draftRestored && <p role="status" className="mb-4 text-sm text-ink-600">Se han recuperado los datos de tu borrador. Si habías seleccionado fotos, vuelve a añadirlas.</p>}
      <fieldset disabled={!ready || working} className="min-w-0">
      <nav aria-label="Pasos del anuncio" className="mb-5">
        <ol className="flex flex-wrap gap-2">
          {steps.map(({ title }, index) => (
            <li key={title}>
              <button type="button" aria-current={step === index ? 'step' : undefined}
                onClick={() => changeStep(index)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${step === index ? 'bg-ink-900 text-white' : 'bg-ink-50 text-ink-700'}`}>
                {index + 1}. {title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <h2 ref={stepHeading} tabIndex={-1} className="mb-4 scroll-mt-24 text-lg font-bold">{steps[step].title}</h2>

      {step !== lastStep ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {steps[step].fields.map(({ key, label, kind }) => {
            const value = values[key];
            const options = propertyOptions[key as keyof typeof propertyOptions];
            const inputId = `listing-${key}`;
            const invalid = Boolean(errors[key]);
            return (
              <div key={key} className={kind === 'textarea' ? 'sm:col-span-2' : ''}>
                <label htmlFor={inputId} className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-ink-800">
                  {kind === 'checkbox' && (
                    <input id={inputId} type="checkbox" checked={value === true}
                      onChange={(event) => setField(key, event.target.checked)} className="h-5 w-5 accent-canal-600" />
                  )}
                  {label}
                  {key === 'energy_class' && <EnergyBadge grade={String(value ?? '')} />}
                </label>
                {options && (
                  <Select id={inputId} value={String(value ?? '')} aria-invalid={invalid}
                    aria-describedby={invalid ? `${inputId}-error` : undefined}
                    onChange={(event) => setField(key, event.target.value)}>
                    <option value="">— Sin especificar —</option>
                    {options.map(([option, optionLabel]) => <option key={option} value={option}>{optionLabel}</option>)}
                  </Select>
                )}
                {kind === 'textarea' && (
                  <textarea id={inputId} rows={6} value={String(value ?? '')} aria-invalid={invalid}
                    aria-describedby={invalid ? `${inputId}-error` : undefined}
                    onChange={(event) => setField(key, event.target.value)}
                    className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
                )}
                {!options && kind !== 'textarea' && kind !== 'checkbox' && (
                  <Input id={inputId} type={kind ? 'number' : 'text'}
                    inputMode={key === 'price' ? 'decimal' : undefined}
                    step={kind === 'number' ? 'any' : kind === 'integer' ? 1 : undefined}
                    value={String(value ?? '')} aria-invalid={invalid}
                    aria-describedby={invalid ? `${inputId}-error` : undefined}
                    onChange={(event) => setField(key, event.target.value)}
                    onBlur={key === 'price' ? () => {
                      const result = propertySchema.shape.price.safeParse(value);
                      if (result.success && result.data !== null) setField(key, priceFormat.format(result.data));
                    } : undefined}
                  />
                )}
                {invalid && <p id={`${inputId}-error`} role="alert" className="mt-1 text-sm text-red-700">{errors[key]}</p>}
              </div>
            );
          })}
        </div>
      ) : (
        <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          addFiles(event.dataTransfer.files);
        }}>
          <div className="rounded-xl border-2 border-dashed border-ink-200 p-4 text-center sm:p-6">
            <input ref={fileInput} type="file" multiple accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="hidden" aria-label="Seleccionar fotos" onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = '';
              }} />
            <Button type="button" onClick={() => fileInput.current?.click()}>📷 Añadir fotos</Button>
            <p className="mt-2 text-sm text-ink-600">JPG, JPEG, PNG o WEBP. También puedes arrastrar tus fotos aquí.</p>
          </div>
          {photos.length > 0 && (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, index) => (
                <li key={photo.id} draggable={!working}
                  onDragStart={(event) => {
                    dragged.current = index;
                    event.dataTransfer.setData('text/plain', String(index));
                    event.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => { dragged.current = null; }}
                  onDrop={(event) => {
                    if (dragged.current === null) return;
                    event.preventDefault();
                    event.stopPropagation();
                    movePhoto(dragged.current, index);
                    dragged.current = null;
                  }}
                  className="min-w-0 overflow-hidden rounded-lg border border-ink-200">
                  <div className="relative aspect-[4/3]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.preview} alt={`Foto ${index + 1}`} draggable={false} className="h-full w-full object-cover" />
                    <GripVertical aria-hidden className="absolute left-1 top-1 h-7 w-7 rounded bg-white/90 p-1" />
                    <button type="button" onClick={() => removePhoto(photo)} aria-label={`Eliminar la foto ${index + 1}`}
                      className="absolute right-1 top-1 rounded bg-white/90 p-2"><X size={16} aria-hidden /></button>
                    {progress[photo.id] !== undefined && (
                      <progress max={100} value={progress[photo.id]} aria-label={`Subida de la foto ${index + 1}`}
                        className="absolute bottom-0 left-0 w-full" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 p-2 text-xs">
                    <button type="button" aria-label="Mover hacia delante" onClick={() => movePhoto(index, index - 1)} className="p-1.5"><ArrowUp size={14} aria-hidden /></button>
                    <button type="button" aria-label="Mover hacia atrás" onClick={() => movePhoto(index, index + 1)} className="p-1.5"><ArrowDown size={14} aria-hidden /></button>
                    {photo.id === coverId ? <strong>Principal</strong> : (
                      <button type="button" className="py-1 text-canal-700 underline"
                        onClick={() => { if (!saving.current) setMainId(photo.id); }}>Marcar como principal</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-4">
        {step > 0 && <Button type="button" variant="outline" onClick={() => changeStep(step - 1)}>Anterior</Button>}
        {step < lastStep ? (
          <Button type="button" onClick={() => changeStep(step + 1)}>Siguiente</Button>
        ) : (
          <>
            <Button type="submit" value="save" variant="outline">Guardar</Button>
            <Button type="submit" value="publish">Publicar</Button>
          </>
        )}
      </div>
      </fieldset>
      {working && <p role="status" className="mt-3 text-sm text-ink-600">Guardando…</p>}
    </form>
  );
}
