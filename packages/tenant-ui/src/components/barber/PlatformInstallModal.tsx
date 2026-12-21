import type { DevicePlatform, PlatformInstallTargets } from '../../services/install-platform.js';

interface PlatformInstallModalProps {
  readonly open: boolean;
  readonly brandTitle: string;
  readonly platform: DevicePlatform;
  readonly targets: PlatformInstallTargets;
  readonly canPromptPwa: boolean;
  readonly onTriggerPwa: () => void;
  readonly onClose: () => void;
}

export function PlatformInstallModal({
  open,
  brandTitle,
  platform,
  targets,
  canPromptPwa,
  onTriggerPwa,
  onClose,
}: PlatformInstallModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Instalar ${brandTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-linea-fuerte bg-panel p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-etiqueta text-[11px] tracking-widest text-acento-texto uppercase">
              Guía de instalación · {platform === 'ios' ? 'iPhone / iPad' : platform === 'android' ? 'Android' : 'Computador'}
            </p>
            <h3 className="mt-1 font-display text-2xl text-crema uppercase">{brandTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de instalación"
            className="min-h-[40px] cursor-pointer rounded-xl border border-linea px-3 font-etiqueta text-xs text-suave hover:text-crema"
          >
            Cerrar
          </button>
        </div>

        {platform === 'ios' && (
          <ol className="space-y-2.5 text-sm text-suave">
            <li className="rounded-xl border border-linea bg-panel-2 p-3">
              <strong className="text-crema">1. Abre este enlace en Safari:</strong> iOS instala apps web directamente desde Safari (sin pasar por App Store).
            </li>
            <li className="rounded-xl border border-linea bg-panel-2 p-3">
              <strong className="text-crema">2. Toca Compartir → «Agregar a inicio»:</strong> se creará el ícono propio de {brandTitle} en tu pantalla principal.
            </li>
          </ol>
        )}

        {platform === 'android' && (
          <div className="space-y-2.5 text-sm text-suave">
            <p className="rounded-xl border border-linea bg-panel-2 p-3">
              <strong className="text-crema">Google Play Store (.aab / TWA):</strong>{' '}
              {targets.playStoreUrl
                ? 'La versión oficial está publicada en Google Play lista para instalar.'
                : 'Enlace Play Store configurable en VITE_PLAY_STORE_URL una vez subas el .aab desde tu cuenta de Play Console.'}
            </p>
            <p className="rounded-xl border border-linea bg-panel-2 p-3">
              <strong className="text-crema">O instala directo por Chrome (PWA):</strong> abre el menú ⋮ → «Instalar aplicación».
            </p>
          </div>
        )}

        {(platform === 'windows' || platform === 'macos' || platform === 'desktop') && (
          <div className="space-y-2.5 text-sm text-suave">
            <p className="rounded-xl border border-linea bg-panel-2 p-3">
              <strong className="text-crema">Opción recomendada (0 advertencias):</strong> instala como App de Escritorio desde Edge o Chrome (ícono en barra superior derecha). No dispara alertas de Windows SmartScreen.
            </p>
            <p className="rounded-xl border border-linea bg-panel-2 p-3">
              <strong className="text-crema">Ejecutable Windows (.exe Tauri):</strong>{' '}
              {targets.windowsExeUrl
                ? 'Descárgalo directo abajo con firma digital.'
                : 'Configura VITE_WINDOWS_EXE_URL cuando firmes el binario con certificado Authenticode (Cloud HSM / Trusted Signing) para evitar el aviso de editor desconocido.'}
            </p>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {targets.playStoreUrl && platform === 'android' && (
            <a
              href={targets.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase"
            >
              Abrir en Play Store →
            </a>
          )}
          {targets.windowsExeUrl && platform === 'windows' && (
            <a
              href={targets.windowsExeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-linea-fuerte bg-panel-2 px-4 font-etiqueta text-xs text-crema uppercase"
            >
              Descargar .exe
            </a>
          )}
          {canPromptPwa && (
            <button
              type="button"
              onClick={() => {
                onTriggerPwa();
                onClose();
              }}
              className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase"
            >
              Instalar PWA ahora
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
