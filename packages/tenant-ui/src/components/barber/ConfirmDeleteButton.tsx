import { useState } from 'react';

interface ConfirmDeleteButtonProps {
  readonly itemLabel: string;
  readonly disabled?: boolean;
  readonly onConfirm: () => Promise<void> | void;
}

export function ConfirmDeleteButton({ itemLabel, disabled = false, onConfirm }: ConfirmDeleteButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={busy || disabled}
          aria-label={`Confirmar quitar ${itemLabel}`}
          onClick={() => {
            setBusy(true);
            Promise.resolve(onConfirm()).finally(() => {
              setBusy(false);
              setConfirming(false);
            });
          }}
          className="min-h-[34px] cursor-pointer rounded-lg border border-neon-rojo bg-neon-rojo px-2.5 font-etiqueta text-[10px] font-bold text-white uppercase disabled:opacity-50"
        >
          {busy ? '...' : 'Sí, quitar'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="min-h-[34px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel px-2 font-etiqueta text-[10px] text-suave uppercase hover:text-crema"
        >
          No
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`Quitar ${itemLabel}`}
      onClick={() => setConfirming(true)}
      className="min-h-[34px] cursor-pointer rounded-lg border border-linea bg-panel px-2.5 font-etiqueta text-[10px] text-suave uppercase transition-colors hover:border-neon-rojo hover:text-neon-rojo disabled:opacity-50"
    >
      Quitar
    </button>
  );
}
