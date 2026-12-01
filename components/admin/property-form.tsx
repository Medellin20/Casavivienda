'use client';

import { spanishLabel } from '@/lib/utils/spanish-display';

import { useAdminAction } from '@/lib/hooks/use-admin-action';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Wand2, Save } from 'lucide-react';
import { propertySchema, type PropertyInput } from '@/lib/validations/property';
import {
  checkPropertyAvailability,
  createProperty,
  updateProperty,
} from '@/actions/admin-properties';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label, FieldError } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { PROPERTY_TYPES } from '@/lib/utils/constants';
import { slugify } from '@/lib/utils/format';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { Amenity, Property } from '@/types/database';

const PROPERTY_DETAIL_VALUES = {
  contractType: ['Période indéterminée', 'Durée déterminée', 'Location temporaire'],
  interiorType: ['Non meublé', 'Semi-meublé', 'Meublé'],
  maintenanceCondition: ['Casi nuevo', 'Excellent', 'Bien', 'À rafraîchir', 'À rénover'],
  constructionType: ['Bâtiment existant', 'Construction neuve'],
};

const BOOLEAN_FIELDS: { key: keyof PropertyInput; label: string }[] = [
  { key: 'hasElevator', label: 'Ascensor' },
  { key: 'hasBalcony', label: 'Balcón' },
  { key: 'hasTerrace', label: 'Terraza' },
  { key: 'hasParking', label: 'Aparcamiento' },
  { key: 'hasGarage', label: 'Garaje' },
  { key: 'hasGarden', label: 'Jardín' },
  { key: 'isFurnished', label: 'Amueblado' },
];

function propertyToFormValues(property: Property, amenityIds: string[]): PropertyInput {
  return {
    title: property.title,
    slug: property.slug,
    propertyType: property.property_type,
    address: property.address ?? '',
    city: property.city,
    postalCode: property.postal_code ?? '',
    neighborhood: property.neighborhood ?? '',
    latitude: property.latitude ?? undefined,
    longitude: property.longitude ?? undefined,
    monthlyPrice: property.monthly_price,
    serviceCharges: property.service_charges,
    depositAmount: property.deposit_amount,
    surfaceM2: property.surface_m2,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    rooms: property.rooms ?? undefined,
    floor: property.floor ?? undefined,
    floorsCount: property.floors_count ?? undefined,
    volumeM3: property.volume_m3 ?? undefined,
    contractType: property.contract_type,
    interiorType: property.interior_type,
    maintenanceCondition: property.maintenance_condition,
    constructionType: property.construction_type,
    constructionYear: property.construction_year ?? undefined,
    energyLabel: property.energy_label ?? '',
    availabilityDetails: property.availability_details ?? '',
    rentalType: property.rental_type ?? '',
    orientation: property.orientation ?? '',
    hotWater: property.hot_water ?? '',
    heating: property.heating ?? '',
    buildingAge: property.building_age ?? '',
    energyConsumption: property.energy_consumption ?? undefined,
    emissionsLabel: property.emissions_label ?? '',
    emissionsAmount: property.emissions_amount ?? undefined,
    hasElevator: property.has_elevator,
    hasBalcony: property.has_balcony,
    hasTerrace: property.has_terrace,
    hasParking: property.has_parking,
    hasGarage: property.has_garage,
    hasGarden: property.has_garden,
    isFurnished: property.is_furnished,
    availableFrom: property.available_from ?? '',
    minimumStayMonths: property.minimum_stay_months ?? 12,
    status: property.status,
    isPublished: property.is_published,
    isFeatured: property.is_featured,
    amenityIds,
  };
}

export function PropertyForm({
  mode,
  propertyId,
  property,
  currentAmenityIds,
  amenities,
}: {
  mode: 'create' | 'edit';
  propertyId?: string;
  property?: Property;
  currentAmenityIds?: string[];
  amenities: Amenity[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useAdminAction();
  const [slugTouched, setSlugTouched] = React.useState(mode === 'edit');
  const [slugExists, setSlugExists] = React.useState(false);
  const [availabilityError, setAvailabilityError] = React.useState(false);
  const [isCheckingSlug, setIsCheckingSlug] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<PropertyInput>({
    resolver: zodResolver(propertySchema),
    defaultValues:
      mode === 'edit' && property
        ? propertyToFormValues(property, currentAmenityIds ?? [])
        : {
            title: '',
            slug: '',
            propertyType: 'appartement',
            city: '',
            monthlyPrice: 0,
            serviceCharges: 0,
            depositAmount: 0,
            surfaceM2: 0,
            bedrooms: 1,
            bathrooms: 1,
            contractType: 'Période indéterminée',
            interiorType: 'Non meublé',
            maintenanceCondition: 'Bien',
            constructionType: 'Bâtiment existant',
            hasElevator: false,
            hasBalcony: false,
            hasTerrace: false,
            hasParking: false,
            hasGarage: false,
            hasGarden: false,
            isFurnished: false,
            minimumStayMonths: 12,
            status: 'draft',
            isPublished: false,
            isFeatured: false,
            amenityIds: [],
          },
  });

  const title = watch('title');
  const slug = watch('slug');
  const debouncedTitle = useDebouncedValue(title, 200);
  const debouncedSlug = useDebouncedValue(slug, 200);

  React.useEffect(() => {
    if (!slugTouched && title) {
      setSlugExists(false);
      setAvailabilityError(false);
      setValue('slug', slugify(title));
    }
  }, [title, slugTouched, setValue]);

  React.useEffect(() => {
    let isCurrent = true;

    if (!debouncedTitle || debouncedTitle.trim().length < 5 || !debouncedSlug) {
      setSlugExists(false);
      setAvailabilityError(false);
      setIsCheckingSlug(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsCheckingSlug(true);
    setAvailabilityError(false);
    checkPropertyAvailability(debouncedTitle, debouncedSlug, mode === 'edit' ? propertyId : undefined)
      .then(({ available }) => {
        if (isCurrent) setSlugExists(!available);
      })
      .catch(() => {
        if (isCurrent) {
          setSlugExists(false);
          setAvailabilityError(true);
        }
      })
      .finally(() => {
        if (isCurrent) setIsCheckingSlug(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [debouncedTitle, debouncedSlug, mode, propertyId]);

  function onSubmit(data: PropertyInput) {
    if (slugExists) {
      setError('slug', { type: 'validate', message: 'Este identificador ya se ha utilizado.' });
      return;
    }

    startTransition(async () => {
      const result =
        mode === 'create' ? await createProperty(data) : await updateProperty(propertyId!, data);

      if (result.success) {
        toast.success(result.message);
        if (mode === 'create' && result.data?.id) {
          router.push(`/admin/appartements/${result.data.id}`);
        } else {
          router.refresh();
        }
      } else {
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, messages]) => {
            const message = messages?.[0];
            if (message) setError(field as keyof PropertyInput, { type: 'server', message });
          });
        }
        toast.error(result.message);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit, () => toast.error('Por favor, corrija los campos indicados.'))} className="space-y-8">
      {/* INFORMATIONS GÉNÉRALES */}
      <FormSection title="Información general">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="title">Título</Label>
            <Input id="title" error={slugExists ? 'duplicate' : errors.title?.message} {...register('title')} />
            <FieldError message={errors.title?.message} />
            {slugExists && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-brick-500">
                Un apartamento ya lleva este título o utiliza este identificador.
            </p>
            )}
            {availabilityError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-brick-500">
                No se puede verificar si este apartamento ya existe. Intente de nuevo en un momento.
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="slug">Slug (URL)</Label>
              <button
                type="button"
                onClick={() => {
                  setValue('slug', slugify(title || ''));
                  setSlugTouched(false);
                  setSlugExists(false);
                  setAvailabilityError(false);
                  clearErrors('slug');
                }}
                className="mb-1.5 flex items-center gap-1 text-xs font-medium text-canal-600 hover:underline"
              >
                <Wand2 className="h-3 w-3" />
                Generar desde el título
              </button>
            </div>
            <Input
              id="slug"
              error={slugExists ? 'duplicate' : errors.slug?.message}
              {...register('slug', {
                onChange: () => {
                  setSlugTouched(true);
                  setSlugExists(false);
                  setAvailabilityError(false);
                  clearErrors('slug');
                },
              })}
            />
            <FieldError message={slugExists ? 'Este identificador ya se ha utilizado.' : errors.slug?.message} />
            {isCheckingSlug && <p className="mt-1.5 text-xs text-ink-400">Verificación de la existencia del bien...</p>}
          </div>
          <div>
            <Label htmlFor="propertyType">Tipo de inmueble</Label>
            <Select id="propertyType" {...register('propertyType')}>
              {PROPERTY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.value === 'appartement' ? 'Piso' : t.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="status">Situación</Label>
            <Select id="status" {...register('status')}>
              <option value="draft">Borrador</option>
              <option value="available">Disponible</option>
              <option value="reserved">Reservado</option>
              <option value="rented">Alquilado</option>
              <option value="unavailable">No disponible</option>
            </Select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-6">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700">
            <Checkbox {...register('isPublished')} />
            Publicado (visible en el sitio web público)
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700">
            <Checkbox {...register('isFeatured')} />
            Poner de relieve en la página de inicio
          </label>
        </div>
      </FormSection>

      {/* LOCALISATION */}
      <FormSection title="Localización">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="address">Dirección completa</Label>
            <Input id="address" placeholder="Comunicada al cliente tras la confirmación de la visita" {...register('address')} />
          </div>
          <div>
            <Label htmlFor="city">Ciudad</Label>
            <Input id="city" placeholder="Ex. Madrid" {...register('city')} />
            <FieldError message={errors.city?.message} />
          </div>
          <div>
            <Label htmlFor="postalCode">Código postal</Label>
            <Input id="postalCode" {...register('postalCode')} />
          </div>
          <div>
            <Label htmlFor="neighborhood">Barrio</Label>
            <Input id="neighborhood" {...register('neighborhood')} />
          </div>
        </div>
      </FormSection>

      {/* TARIFS */}
      <FormSection title="Tarifas">
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
          <div>
            <Label htmlFor="monthlyPrice">Alquiler mensual (€)</Label>
            <Input id="monthlyPrice" type="number" step="1" {...register('monthlyPrice')} />
            <FieldError message={errors.monthlyPrice?.message} />
          </div>
          <div>
            <Label htmlFor="depositAmount">Depósito de garantía (€)</Label>
            <Input id="depositAmount" type="number" step="1" {...register('depositAmount')} />
            <FieldError message={errors.depositAmount?.message} />
          </div>
        </div>
      </FormSection>

      {/* CARACTÉRISTIQUES */}
      <FormSection title="Características">
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:grid-cols-4">
          <div>
            <Label htmlFor="surfaceM2">Superficie (m²)</Label>
            <Input id="surfaceM2" type="number" step="0.5" {...register('surfaceM2')} />
            <FieldError message={errors.surfaceM2?.message} />
          </div>
          <div>
            <Label htmlFor="bedrooms">Habitaciones</Label>
            <Input id="bedrooms" type="number" {...register('bedrooms')} />
            <FieldError message={errors.bedrooms?.message} />
          </div>
          <div>
            <Label htmlFor="bathrooms">Baños</Label>
            <Input id="bathrooms" type="number" {...register('bathrooms')} />
            <FieldError message={errors.bathrooms?.message} />
          </div>
          <div>
            <Label htmlFor="rooms">Estancias</Label>
            <Input id="rooms" type="number" {...register('rooms')} />
            <FieldError message={errors.rooms?.message} />
          </div>
          <div>
            <Label htmlFor="floor">Planta</Label>
            <Input id="floor" type="number" {...register('floor')} />
            <FieldError message={errors.floor?.message} />
          </div>
          <div>
            <Label htmlFor="floorsCount">Número de plantas</Label>
            <Input id="floorsCount" type="number" min="1" {...register('floorsCount')} />
            <FieldError message={errors.floorsCount?.message} />
          </div>
          <div>
            <Label htmlFor="volumeM3">Volumen (m³)</Label>
            <Input id="volumeM3" type="number" step="0.5" {...register('volumeM3')} />
            <FieldError message={errors.volumeM3?.message} />
          </div>
          <div>
            <Label htmlFor="availableFrom">Disponible a partir del</Label>
            <Input id="availableFrom" type="date" {...register('availableFrom')} />
          </div>
          <div>
            <Label htmlFor="minimumStayMonths">Duración mínima (meses)</Label>
            <Input id="minimumStayMonths" type="number" {...register('minimumStayMonths')} />
            <FieldError message={errors.minimumStayMonths?.message} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3">
          {BOOLEAN_FIELDS.map((field) => (
            <label key={field.key} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700">
              <Checkbox {...register(field.key as any)} />
              {field.label}
            </label>
          ))}
        </div>
      </FormSection>

      <FormSection title="Disponibilidad y estado">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="availabilityDetails">Disponibilidad</Label>
            <Input id="availabilityDetails" maxLength={120} placeholder="Ej. Sin restricciones" {...register('availabilityDetails')} />
            <FieldError message={errors.availabilityDetails?.message} />
          </div>
          <div>
            <Label htmlFor="rentalType">Tipo de alquiler</Label>
            <Input id="rentalType" maxLength={120} placeholder="Ej. Larga duración" {...register('rentalType')} />
            <FieldError message={errors.rentalType?.message} />
          </div>
          <div>
            <Label htmlFor="orientation">Orientación</Label>
            <Input id="orientation" maxLength={120} placeholder="Ej. Noroeste" {...register('orientation')} />
            <FieldError message={errors.orientation?.message} />
          </div>
          <div>
            <Label htmlFor="hotWater">Agua caliente</Label>
            <Input id="hotWater" maxLength={120} placeholder="Ej. Gas natural" {...register('hotWater')} />
            <FieldError message={errors.hotWater?.message} />
          </div>
          <div>
            <Label htmlFor="heating">Calefacción</Label>
            <Input id="heating" maxLength={120} placeholder="Ej. Gas natural" {...register('heating')} />
            <FieldError message={errors.heating?.message} />
          </div>
          <div>
            <Label htmlFor="contractType">Tipo de contrato</Label>
            <Select id="contractType" {...register('contractType')}>
              <PropertyDetailOptions values={PROPERTY_DETAIL_VALUES.contractType} current={property?.contract_type} />
            </Select>
          </div>
          <div>
            <Label htmlFor="interiorType">Interior</Label>
            <Select id="interiorType" {...register('interiorType')}>
              <PropertyDetailOptions values={PROPERTY_DETAIL_VALUES.interiorType} current={property?.interior_type} />
            </Select>
          </div>
          <div>
            <Label htmlFor="maintenanceCondition">Estado</Label>
            <Select id="maintenanceCondition" {...register('maintenanceCondition')}>
              <PropertyDetailOptions values={PROPERTY_DETAIL_VALUES.maintenanceCondition} current={property?.maintenance_condition} />
            </Select>
          </div>
        </div>
      </FormSection>

      <FormSection title="Construcción y energía">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="buildingAge">Antigüedad</Label>
            <Input id="buildingAge" maxLength={120} placeholder="Ej. 70 a 100 años" {...register('buildingAge')} />
            <FieldError message={errors.buildingAge?.message} />
          </div>
          <div>
            <Label htmlFor="constructionType">Tipo de construcción</Label>
            <Select id="constructionType" {...register('constructionType')}>
              <PropertyDetailOptions values={PROPERTY_DETAIL_VALUES.constructionType} current={property?.construction_type} />
            </Select>
          </div>
          <div>
            <Label htmlFor="constructionYear">Año de construcción</Label>
            <Input id="constructionYear" type="number" min="1000" max="2200" {...register('constructionYear')} />
            <FieldError message={errors.constructionYear?.message} />
          </div>
          <div>
            <Label htmlFor="energyLabel">Clase energética</Label>
            <Select id="energyLabel" {...register('energyLabel')}>
              <option value="">Sin información</option>
              <PropertyDetailOptions
                values={['A++++', 'A+++', 'A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G']}
                current={property?.energy_label ?? undefined}
              />
            </Select>
          </div>
          <div>
            <Label htmlFor="energyConsumption">Consumo energético (kWh/m² al año)</Label>
            <Input id="energyConsumption" type="number" min="0" step="any" {...register('energyConsumption')} />
            <FieldError message={errors.energyConsumption?.message} />
          </div>
          <div>
            <Label htmlFor="emissionsLabel">Clase de emisiones</Label>
            <Select id="emissionsLabel" {...register('emissionsLabel')}>
              <option value="">Sin información</option>
              <PropertyDetailOptions values={['A', 'B', 'C', 'D', 'E', 'F', 'G']} />
            </Select>
            <FieldError message={errors.emissionsLabel?.message} />
          </div>
          <div>
            <Label htmlFor="emissionsAmount">Emisiones (kg de CO₂/m² al año)</Label>
            <Input id="emissionsAmount" type="number" min="0" step="any" {...register('emissionsAmount')} />
            <FieldError message={errors.emissionsAmount?.message} />
          </div>
        </div>
      </FormSection>

      {/* ÉQUIPEMENTS */}
      <FormSection title="Equipo">
        <Controller
          control={control}
          name="amenityIds"
          render={({ field }) => (
            <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3">
              {amenities.map((amenity) => {
                const checked = field.value?.includes(amenity.id);
                return (
                  <label key={amenity.id} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700">
                    <Checkbox
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) field.onChange([...(field.value ?? []), amenity.id]);
                        else field.onChange((field.value ?? []).filter((id) => id !== amenity.id));
                      }}
                    />
                    {spanishLabel(amenity.label_fr)}
                  </label>
                );
              })}
            </div>
          )}
        />
      </FormSection>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" size="lg" isLoading={isPending} className="w-full shadow-lifted sm:w-auto">
          <Save className="h-4.5 w-4.5" />
          {mode === 'create' ? 'Crear la ficha' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
      <h2 className="mb-4 font-bold text-ink-900">{title}</h2>
      {children}
    </div>
  );
}

function PropertyDetailOptions({ values, current }: { values: string[]; current?: string }) {
  const options = current && !values.includes(current) ? [...values, current] : values;
  return options.map((value) => <option key={value} value={value}>{spanishLabel(value)}</option>);
}
