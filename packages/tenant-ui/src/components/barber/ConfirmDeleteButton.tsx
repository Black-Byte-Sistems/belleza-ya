import { useState } from 'react';
import { BTN_DANGER, BTN_QUIET } from './panel-ui.js';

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
          className={BTN_DANGER}
        >
          {busy ? 'Quitando...' : 'Sí, quitar'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className={BTN_QUIET}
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
      className={`${BTN_QUIET} hover:text-neon-rojo`}
    >
      Quitar
    </button>
  );
}
