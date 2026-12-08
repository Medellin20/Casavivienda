'use client';

import { useEffect, useId, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

export function Drawer({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-ink-950/50 open:flex open:justify-end">
      {open && (
        <motion.div initial={reducedMotion ? false : { x: 32, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.22 }}
          className="flex h-full w-full max-w-sm flex-col bg-white shadow-lifted sm:max-w-md">
          <div className="flex items-center justify-between gap-4 border-b border-ink-100 px-5 py-4">
            <h2 id={titleId} className="font-display text-xl font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-sand-100">
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-5">{children}</div>
        </motion.div>
      )}
    </dialog>
  );
}
