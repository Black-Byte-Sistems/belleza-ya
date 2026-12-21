import { useState } from 'react';
import { BusinessVertical } from '@belleza-ya/shared';
import {
  detectDevicePlatform,
  resolveInstallTargets,
  type DevicePlatform,
} from '@belleza-ya/tenant-ui';
import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL } from '../config/brand.js';

type TabPlatform = 'android' | 'ios' | 'windows';

function normalizeInitialTab(detected: DevicePlatform): TabPlatform {
  if (detected === 'android') return 'android';
  if (detected === 'ios') return 'ios';
  return 'windows';
}

export function DescargaApps() {
  const [detected] = useState<DevicePlatform>(() => detectDevicePlatform());
  const [tab, setTab] = useState<TabPlatform>(() => normalizeInitialTab(detectDevicePlatform()));
  const targetsBarber = resolveInstallTargets(BusinessVertical.BARBER);

  const detectedName =
    detected === 'android' ? 'Android' : detected === 'ios' ? 'iPhone / iPad' : 'PC / Escritorio';

  return (
    <section className="hs-apps" id="apps" aria-labelledby="t-apps">
      <div className="hs-apps-head">
        <div>
          <p className="hs-apps-label hs-rev">Celular y computador</p>
          <h2 className="hs-apps-title hs-rev" id="t-apps">
            Úsalo donde trabajas.
          </h2>
        </div>
        <p className="hs-apps-copy hs-rev">
          Detectamos tu equipo ({detectedName}) para darte la instalación más limpia en Google Play, Safari iOS o PC de recepción sin advertencias de SmartScreen.
        </p>
      </div>

      <div className="hs-apps-tabs" role="tablist" aria-label="Elige tu dispositivo">
        {(
          [
            { id: 'android', label: 'Android · Play Store & PWA' },
            { id: 'ios', label: 'iPhone / iPad · Safari PWA' },
            { id: 'windows', label: 'PC Windows · PWA & .exe' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`hs-apps-tab${tab === item.id ? ' is-active' : ''}`}
          >
            {item.label}
            {normalizeInitialTab(detected) === item.id ? ' · Tu equipo' : ''}
          </button>
        ))}
      </div>

      <div className="hs-apps-grid" role="tabpanel">
        {tab === 'android' ? (
          <>
            <article className="hs-apps-card">
              <span className="hs-apps-badge">Google Play Store (.aab / TWA)</span>
              <h3>Descarga oficial en tu equipo Android</h3>
              <p>
                Mantiene {BRAND_NAME} conectado con notificaciones, acceso directo en el cajón de apps y actualización automática sin instalar APKs sueltos.
              </p>
              {targetsBarber.playStoreUrl ? (
                <a className="hs-btn hs-btn--ink" href={targetsBarber.playStoreUrl} target="_blank" rel="noreferrer">
                  Abrir en Google Play →
                </a>
              ) : (
                <a className="hs-btn hs-btn--ink" href={BARBER_DEMO_URL}>
                  Probar app Android (PWA) →
                </a>
              )}
            </article>
            <article className="hs-apps-card hs-apps-card--dashed">
              <span className="hs-apps-badge">Instalación directa Chrome</span>
              <h3>Menú ⋮ → Instalar aplicación</h3>
              <p>
                Corre igual para Barbería y Estética sin ocupar almacenamiento pesado en el teléfono de cada barbero o manicurista.
              </p>
              <a className="hs-btn hs-btn--outline-ink" href={ESTETICA_DEMO_URL}>
                Abrir portal Estética →
              </a>
            </article>
          </>
        ) : null}

        {tab === 'ios' ? (
          <>
            <article className="hs-apps-card">
              <span className="hs-apps-badge">iPhone / iPad · Safari PWA</span>
              <h3>Instalación en 10 segundos sin App Store</h3>
              <p>
                Abre tu enlace en Safari, toca Compartir (↑) y elige Agregar a pantalla de inicio. Se ejecuta en pantalla completa como app nativa.
              </p>
              <a className="hs-btn hs-btn--ink" href={ESTETICA_DEMO_URL}>
                Abrir portal en Safari →
              </a>
            </article>
            <article className="hs-apps-card hs-apps-card--dashed">
              <span className="hs-apps-badge">Cero fricción para clientes</span>
              <h3>Quien reserva no instala nada</h3>
              <p>
                Tu cliente abre el enlace desde Instagram, elige especialista y hora, paga el anticipo y recibe recordatorios sin crear contraseñas.
              </p>
              <a className="hs-btn hs-btn--outline-ink" href={BARBER_DEMO_URL}>
                Probar enlace Barbería →
              </a>
            </article>
          </>
        ) : null}

        {tab === 'windows' ? (
          <>
            <article className="hs-apps-card">
              <span className="hs-apps-badge">Recomendado hoy · 0 alertas</span>
              <h3>Instala en Windows desde Edge o Chrome</h3>
              <p>
                Abre tu panel en Edge o Chrome y pulsa el ícono de instalar en la barra superior. Queda en la barra de tareas con 0 avisos de Windows SmartScreen.
              </p>
              <a className="hs-btn hs-btn--ink" href={`${BARBER_DEMO_URL}/panel`}>
                Abrir panel PC ahora →
              </a>
            </article>
            <article className="hs-apps-card hs-apps-card--dashed">
              <span className="hs-apps-badge">Ejecutable Tauri (.exe)</span>
              <h3>Binario Windows con firma Authenticode</h3>
              <p>
                Para distribuir un .exe nativo sin el aviso «Windows protegió su PC», se firma en CI con certificado Authenticode / Azure Trusted Signing.
              </p>
              {targetsBarber.windowsExeUrl ? (
                <a className="hs-btn hs-btn--outline-ink" href={targetsBarber.windowsExeUrl} target="_blank" rel="noreferrer">
                  Descargar .exe firmado →
                </a>
              ) : (
                <span className="hs-apps-note">Configurable vía VITE_WINDOWS_EXE_URL</span>
              )}
            </article>
          </>
        ) : null}
      </div>
    </section>
  );
}
