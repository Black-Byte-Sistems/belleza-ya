import type { FormEvent, ReactNode, RefObject } from 'react';
import { ConfirmDeleteButton } from './ConfirmDeleteButton.js';
import { BTN_PRIMARY, BTN_QUIET } from './panel-ui.js';

interface PanelFormShellProps {
  readonly formRef: RefObject<HTMLFormElement | null>;
  readonly title: string;
  readonly saving: boolean;
  readonly error: string | null;
  readonly submitLabel?: string;
  /** Present only while editing an existing record. */
  readonly deletion?: { readonly itemLabel: string; readonly onConfirm: () => Promise<void> } | undefined;
  readonly onSubmit: (ev: FormEvent<HTMLFormElement>) => Promise<void>;
  readonly onCancel: () => void;
  readonly children: ReactNode;
}

export function PanelFormShell({
  formRef,
  title,
  saving,
  error,
  submitLabel = 'Guardar',
  deletion,
  onSubmit,
  onCancel,
  children,
}: PanelFormShellProps) {
  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(ev) => void onSubmit(ev)}
      className="scroll-mt-4 space-y-4 rounded-2xl border border-acento bg-panel p-4 sm:p-5"
    >
      <h3 className="text-lg font-semibold text-crema">{title}</h3>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{children}</div>
      {error && <p role="alert" className="text-sm font-semibold text-neon-rojo">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          {saving ? 'Guardando...' : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className={BTN_QUIET}>Cancelar</button>
        {deletion && (
          <span className="ml-auto">
            <ConfirmDeleteButton itemLabel={deletion.itemLabel} onConfirm={deletion.onConfirm} />
          </span>
        )}
      </div>
    </form>
  );
}
