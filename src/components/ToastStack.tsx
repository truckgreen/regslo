import { Bell, Heart, X } from 'lucide-react';
import type { ToastMessage } from '../types/wrapped';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-24 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6"
    >
      {toasts.map((toast) => {
        const accent =
          toast.tone === 'romantic'
            ? 'border-[#e14d6a]/45 bg-[#1b1115]/95'
            : toast.tone === 'success'
              ? 'border-[#dfb479]/45 bg-[#191511]/95'
              : 'border-white/15 bg-[#151113]/95';

        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-in pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md ${accent}`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#e14d6a]">
                {toast.tone === 'romantic' ? (
                  <Heart className="h-4 w-4 fill-[#e14d6a]/30" />
                ) : (
                  <Bell className="h-4 w-4 text-[#dfb479]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#f7f1eb]">{toast.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#b9a9a4]">{toast.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#b9a9a4] transition-colors hover:bg-white/10 hover:text-[#f7f1eb]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
