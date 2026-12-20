import { useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';

interface PinGateModalProps {
  expectedPin: string;
  onUnlock: () => void;
  onCancel: () => void;
}

export function PinGateModal({ expectedPin, onUnlock, onCancel }: PinGateModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin.trim()) {
      onUnlock();
      return;
    }
    setError('PIN incorrecto. Intenta de nuevo.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Acceso al editor"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="animate-toast-in w-full max-w-sm rounded-3xl border border-white/15 bg-[#151113] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e14d6a]/15 text-[#e14d6a]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">Zona de creador</h2>
              <p className="text-xs text-[#b9a9a4]">Ingresa tu PIN para editar el regalo.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#b9a9a4] hover:bg-white/10 hover:text-[#f7f1eb]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="creator-pin-input" className="mb-1.5 block text-xs text-[#b9a9a4]">
              PIN de acceso
            </label>
            <input
              id="creator-pin-input"
              type="password"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              autoFocus
              placeholder="••••"
              className="font-mono w-full rounded-xl border border-white/15 bg-[#0c0a0b] px-4 py-3 text-base tracking-widest text-[#f7f1eb] focus:border-[#dfb479] focus:outline-none"
            />
            {error && <p className="mt-2 text-xs text-[#e14d6a]">{error}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[42px] rounded-full px-4 text-sm text-[#b9a9a4] hover:text-[#f7f1eb]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-full bg-[#e14d6a] px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
            >
              Entrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
