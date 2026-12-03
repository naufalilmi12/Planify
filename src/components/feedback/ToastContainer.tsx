import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, type ToastType } from '@/src/contexts/ToastContext';

function ToastIcon({ type }: { type: ToastType }) {
  if (type === 'success') {
    return <CheckCircle2 className="h-5 w-5 text-[#F7F3EF] shrink-0" aria-hidden="true" />;
  }
  if (type === 'error') {
    return <AlertCircle className="h-5 w-5 text-[#F7F3EF] shrink-0" aria-hidden="true" />;
  }
  return <Info className="h-5 w-5 text-[#F7F3EF] shrink-0" aria-hidden="true" />;
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="pointer-events-none fixed top-4 right-4 left-4 sm:left-auto z-50 flex flex-col items-end gap-2.5 sm:w-96"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const surfaceClass =
            toast.type === 'error'
              ? 'bg-[#783B4B] text-[#F7F3EF] border-[#783B4B]'
              : 'bg-[#29242A] text-[#F7F3EF] border-[#29242A]';

          return (
            <motion.div
              key={toast.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={[
                'pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-4',
                surfaceClass,
              ].join(' ')}
            >
              <ToastIcon type={toast.type} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="mt-1 text-xs leading-relaxed text-[#F7F3EF]/80">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="flex h-8 w-8 -mr-1.5 -mt-1.5 items-center justify-center rounded-lg text-[#F7F3EF]/75 hover:bg-[#F7F3EF]/12 hover:text-[#F7F3EF] transition-colors shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
