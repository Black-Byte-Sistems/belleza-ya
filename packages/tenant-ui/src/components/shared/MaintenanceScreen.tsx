import { BusinessVertical, DEFAULT_BRAND_NAME, type MaintenanceStatusDto } from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../../types/index.js';

interface MaintenanceScreenProps {
  readonly preset: VerticalCopyPreset;
  readonly status: MaintenanceStatusDto;
  readonly retrying: boolean;
  readonly onRetry: () => void;
}

/** Dedicated maintenance view mounted via Hard Route Gating (zero operational DOM behind overlays). */
export function MaintenanceScreen({ preset, status, retrying, onRetry }: MaintenanceScreenProps) {
  const isNails = preset.vertical === BusinessVertical.NAILS_BEAUTY;
  const pageBg = isNails
    ? 'bg-[#F8F5F0] text-[#1A1614]'
    : 'bg-[#08090C] text-[#F1EEE8]';
  const cardCls = isNails
    ? 'border-[#1A1614]/15 bg-white/90 text-[#1A1614] shadow-xl'
    : 'border-white/12 bg-[#111319]/95 text-[#F1EEE8] shadow-2xl';
  const badgeCls = isNails
    ? 'border-[#9E334B]/30 bg-[#9E334B]/10 text-[#9E334B]'
    : 'border-[#D2A65A]/35 bg-[#D2A65A]/12 text-[#D2A65A]';
  const mutedCls = isNails ? 'text-[#5A524C]' : 'text-[#A6ACB8]';
  const buttonCls = isNails
    ? 'bg-[#9E334B] text-white hover:bg-[#82273B]'
    : 'bg-[#D2A65A] text-[#08090C] hover:bg-[#E0BA73]';

  return (
    <main
      id="main"
      role="main"
      className={`flex min-h-screen w-full items-center justify-center px-4 py-12 ${pageBg}`}
    >
      <section
        aria-live="polite"
        className={`w-full max-w-lg rounded-2xl border p-8 sm:p-10 ${cardCls}`}
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <span className="font-etiqueta text-xs font-bold tracking-[0.22em] uppercase">
            {DEFAULT_BRAND_NAME}
          </span>
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-etiqueta text-[11px] font-semibold tracking-wider uppercase ${badgeCls}`}
          >
            <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
            Actualización en curso
          </span>
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Estamos mejorando el servicio
        </h1>

        <p className={`mt-4 text-base leading-relaxed ${mutedCls}`}>{status.message}</p>

        <div
          className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
            isNails ? 'border-[#1A1614]/10 bg-[#F8F5F0]' : 'border-white/10 bg-white/[0.03]'
          }`}
        >
          <p className="font-medium">
            Tus citas agendadas, caja, inventario y anticipos permanecen intactos.
          </p>
          {status.estimatedReturnAt ? (
            <p className={`mt-1 text-xs ${mutedCls}`}>
              Regreso estimado: <strong className="font-mono">{status.estimatedReturnAt}</strong>
            </p>
          ) : null}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={retrying}
            onClick={onRetry}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${buttonCls}`}
          >
            {retrying ? 'Verificando servicio...' : 'Verificar si ya volvimos'}
          </button>
          <span className={`font-mono text-[11px] ${mutedCls}`}>HTTP 503 · Pausa segura</span>
        </div>
      </section>
    </main>
  );
}
