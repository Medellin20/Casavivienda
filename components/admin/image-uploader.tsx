'use client';

import { useAdminAction } from '@/lib/hooks/use-admin-action';

import * as React from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import { UploadCloud, Star, Trash2, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import {
  uploadPropertyImages,
  deletePropertyImage,
  setPrimaryPropertyImage,
  reorderPropertyImages,
} from '@/actions/admin-images';
import type { PropertyImage } from '@/types/database';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

export function ImageUploader({ propertyId, initialImages }: { propertyId: string; initialImages: PropertyImage[] }) {
  const [images, setImages] = React.useState<PropertyImage[]>(
    [...initialImages].sort((a, b) => a.sort_order - b.sort_order)
  );
  const [isUploading, setIsUploading] = React.useState(false);
  const [pendingCount, setPendingCount] = React.useState(0);
  const [imageToDelete, setImageToDelete] = React.useState<PropertyImage | null>(null);
  const [isPending, startTransition] = useAdminAction();
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFiles(fileList: FileList | null) {
    if (isUploading || isPending || !fileList || fileList.length === 0) return;
    setIsUploading(true);
    setPendingCount(fileList.length);

    const formData = new FormData();
    Array.from(fileList).forEach((file) => formData.append('images', file));

    try {
      const result = await uploadPropertyImages(propertyId, formData);
      if (result.success && result.data) {
        setImages((prev) => [...prev, ...result.data!].sort((a, b) => a.sort_order - b.sort_order));
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error('Envío interrumpido. Las fotos ya añadidas se conservan.');
    } finally {
      setIsUploading(false);
      setPendingCount(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function handleDelete() {
    if (isUploading || isPending || !imageToDelete) return;
    const imageId = imageToDelete.id;
    const previousImages = images;
    setImageToDelete(null);

    startTransition(async () => {
      const wasPrimary = previousImages.find((i) => i.id === imageId)?.is_primary;
      const remaining = previousImages.filter((i) => i.id !== imageId);
      setImages(wasPrimary && remaining[0] ? remaining.map((img, i) => (i === 0 ? { ...img, is_primary: true } : img)) : remaining);

      try {
        const result = await deletePropertyImage(imageId);
        if (result.success) {
          toast.success(result.message);
        } else {
          setImages(previousImages);
          toast.error(result.message);
        }
      } catch {
        setImages(previousImages);
        toast.error('Conexión imposible. La foto no ha sido eliminada.');
      }
    });
  }

  function handleSetPrimary(imageId: string) {
    if (isUploading || isPending) return;
    const previousImages = images;
    setImages((prev) => prev.map((img) => ({ ...img, is_primary: img.id === imageId })));
    startTransition(async () => {
      try {
        const result = await setPrimaryPropertyImage(propertyId, imageId);
        if (!result.success) {
          setImages(previousImages);
          toast.error(result.message);
        }
      } catch {
        setImages(previousImages);
        toast.error('Conexión imposible. No se ha modificado la imagen principal de la imagen.');
      }
    });
  }

  function move(index: number, direction: -1 | 1) {
    if (isUploading || isPending) return;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= images.length) return;
    const next = [...images];
    const previousImages = images;
    [next[index], next[newIndex]] = [next[newIndex], next[index]];
    setImages(next.map((image, sort_order) => ({ ...image, sort_order })));
    startTransition(async () => {
      try {
        const result = await reorderPropertyImages(propertyId, next.map((i) => i.id));
        if (!result.success) {
          setImages(previousImages);
          toast.error(result.message);
        }
      } catch {
        setImages(previousImages);
        toast.error('Conexión imposible. El orden de las fotos de la cámara no ha sido modificado.');
      }
    });
  }

  return (
    <div>
      <label
        htmlFor="property-images-input"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-200 bg-sand-100/50 px-4 py-8 text-center transition-colors hover:border-ink-300 hover:bg-sand-100',
          (isUploading || isPending) && 'pointer-events-none opacity-70'
        )}
      >
        {isUploading ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-ink-500" />
            <p className="text-sm font-medium text-ink-600">
              Televersación de {pendingCount} imagen{pendingCount > 1 ? 's' : ''}...
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="h-6 w-6 text-ink-400" />
            <p className="text-sm font-medium text-ink-600">
              Haga clic para seleccionar fotos, o arrastre-deposite aquí
            </p>
            <p className="text-xs text-ink-400">JPG, PNG, WebP o AVIF. Máximo 10 MB por imagen.</p>
          </>
        )}
      </label>
      <input
        ref={inputRef}
        id="property-images-input"
        type="file"
        multiple
        disabled={isUploading || isPending}
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {images.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <div
              key={image.id}
              className={cn(
                'group relative aspect-[4/3] overflow-hidden rounded-xl border-2',
                image.is_primary ? 'border-canal-500' : 'border-transparent'
              )}
            >
              <Image src={image.url} alt="" fill sizes="200px" className="object-cover" />

              {image.is_primary && (
                <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-canal-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  <Star className="h-2.5 w-2.5 fill-white" />
                  Principal
                </span>
              )}

              <div className="absolute inset-x-0 bottom-0 flex min-h-11 items-center justify-center gap-1 bg-ink-950/55 px-1.5 py-1.5 opacity-100 transition-all md:inset-0 md:bg-ink-950/0 md:opacity-0 md:group-hover:bg-ink-950/50 md:group-hover:opacity-100 md:group-focus-within:bg-ink-950/50 md:group-focus-within:opacity-100">
                {!image.is_primary && (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(image.id)}
                    disabled={isUploading || isPending}
                    title="Definir como imagen principal"
                    className="rounded-full bg-white/90 p-1.5 text-ink-700 hover:bg-white"
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={isUploading || isPending || index === 0}
                  title="Mover a la izquierda"
                  className="rounded-full bg-white/90 p-1.5 text-ink-700 hover:bg-white disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={isUploading || isPending || index === images.length - 1}
                  title="Mover a la derecha"
                  className="rounded-full bg-white/90 p-1.5 text-ink-700 hover:bg-white disabled:opacity-40"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setImageToDelete(image)}
                  disabled={isUploading || isPending}
                  title="Eliminar"
                  className="rounded-full bg-white/90 p-1.5 text-brick-500 hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={imageToDelete !== null}
        onClose={() => setImageToDelete(null)}
        title="¿Eliminar esta foto?"
      >
        <p className="text-sm text-ink-500">
          La foto será retirada del alojamiento y eliminada definitivamente del almacenamiento.
        </p>
        <div className="mt-6 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => setImageToDelete(null)}>
            Cancelar
          </Button>
          <Button variant="destructive" className="flex-1" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Eliminar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
