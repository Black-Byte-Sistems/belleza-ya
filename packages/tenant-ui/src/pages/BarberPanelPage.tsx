import { useEffect, useState } from 'react';
import { AppointmentStatus, UserRole, type AppointmentDto } from '@belleza-ya/shared';
import { BarberAgendaList } from '../components/barber/BarberAgendaList.js';
import { BarberLoginCard } from '../components/barber/BarberLoginCard.js';
import { CashSummaryPanel } from '../components/barber/CashSummaryPanel.js';
import { ChairBlockForm } from '../components/barber/ChairBlockForm.js';
import { CheckoutDrawer } from '../components/barber/CheckoutDrawer.js';
import { DailyRosterPanel } from '../components/barber/DailyRosterPanel.js';
import { PwaInstallCard } from '../components/barber/PwaInstallCard.js';
import { TenantSettingsPanel } from '../components/barber/TenantSettingsPanel.js';
import { StatusBadge } from '../components/shared/StatusBadge.js';
import { useBarberWorkspace } from '../hooks/useBarberWorkspace.js';
import { apiClient } from '../services/api-client.js';
import { applyTenantBrandingToDocument } from '../services/vertical-presets.js';
import type { VerticalCopyPreset } from '../types/index.js';

type PanelTab = 'agenda' | 'roster' | 'blocks' | 'cash' | 'settings';

interface BarberPanelPageProps {
  readonly preset: VerticalCopyPreset;
}

export function BarberPanelPage({ preset }: BarberPanelPageProps) {
  const { tenants, session, workspace, mode, authenticate, logout } = useBarberWorkspace(preset.vertical);
  const [activeTab, setActiveTab] = useState<PanelTab>('agenda');
  const [checkoutTarget, setCheckoutTarget] = useState<AppointmentDto | null>(null);

  useEffect(() => {
    applyTenantBrandingToDocument(workspace?.tenant.branding);
  }, [workspace?.tenant.branding]);

  const isOwner = session?.user.role === UserRole.OWNER;
  const tabs: { id: PanelTab; label: string }[] = [
    { id: 'agenda', label: 'Agenda' },
    ...(isOwner ? [{ id: 'roster' as const, label: preset.rosterTabLabel }] : []),
    { id: 'blocks', label: 'Bloqueos' },
    { id: 'cash', label: isOwner ? 'Caja y nómina' : 'Mis comisiones' },
    ...(isOwner ? [{ id: 'settings' as const, label: 'Marca y servicios' }] : []),
  ];

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-4 border-b border-linea pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">{preset.panelEyebrow}</p>
          <h1 className="mt-1 font-display text-4xl leading-none text-crema uppercase sm:text-5xl">
            {workspace?.tenant.businessName ?? session?.user.businessName ?? preset.panelDefaultTitle}
          </h1>
          {session && (
            <p className="mt-1.5 text-sm text-suave">
              Sesión: <strong className="text-crema">{session.user.fullName}</strong> (
              {isOwner ? 'Dueño' : preset.specialistSingular})
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge mode={mode} onResetDemo={() => apiClient.resetDemo()} />
          {session && (
            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] cursor-pointer rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 font-etiqueta text-xs text-crema uppercase transition-colors hover:border-neon-rojo"
            >
              Salir
            </button>
          )}
        </div>
      </header>

      <PwaInstallCard preset={preset} />

      {!session ? (
        <BarberLoginCard
          preset={preset}
          tenants={tenants}
          onAuthenticated={(auth) => {
            authenticate(auth);
            setActiveTab('agenda');
          }}
        />
      ) : (
        workspace && (
          <div className="space-y-5">
            <nav aria-label="Secciones del panel" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] cursor-pointer rounded-xl border px-4 font-etiqueta text-xs uppercase transition-colors ${
                    activeTab === tab.id
                      ? 'border-acento bg-acento font-bold text-tinta'
                      : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {activeTab === 'agenda' && (
              <BarberAgendaList
                preset={preset}
                user={session.user}
                roster={workspace.roster}
                appointments={workspace.appointments}
                loyaltyByPhone={workspace.loyaltyByPhone}
                onStartCheckout={setCheckoutTarget}
                onUpdateStatus={(appointmentId, status: AppointmentStatus) =>
                  apiClient.updateAppointmentStatus(session, { tenantId: session.user.tenantId, appointmentId, status })
                }
              />
            )}

            {activeTab === 'roster' && isOwner && (
              <DailyRosterPanel
                preset={preset}
                tenantId={session.user.tenantId}
                roster={workspace.roster}
                onUpdateRoster={(input) => apiClient.updateDailyRoster(session, input)}
              />
            )}

            {activeTab === 'blocks' && (
              <ChairBlockForm
                preset={preset}
                user={session.user}
                roster={workspace.roster}
                blocks={workspace.blocks}
                onCreateBlock={async (input) => { await apiClient.createChairBlock(session, input); }}
                onDeleteBlock={(blockId) => apiClient.deleteChairBlock(session, blockId)}
              />
            )}

            {activeTab === 'cash' && (
              <CashSummaryPanel preset={preset} user={session.user} summary={workspace.cashSummary} products={workspace.products} />
            )}

            {activeTab === 'settings' && isOwner && (
              <TenantSettingsPanel
                preset={preset}
                tenant={workspace.tenant}
                services={workspace.services}
                products={workspace.products}
                onUpdateSettings={async (patch) => { await apiClient.updateTenantSettings(session, patch); }}
                onCreateCatalogItem={async (item) => { await apiClient.createCatalogItem(session, item); }}
              />
            )}

            <CheckoutDrawer
              preset={preset}
              tenant={workspace.tenant}
              appointment={checkoutTarget}
              products={workspace.products}
              loyalty={
                checkoutTarget
                  ? (workspace.loyaltyByPhone[`${checkoutTarget.tenantId}:${checkoutTarget.customerPhone}`] ?? null)
                  : null
              }
              onClose={() => setCheckoutTarget(null)}
              onConfirm={async (input) => { await apiClient.checkoutAppointment(session, input); }}
            />
          </div>
        )
      )}
    </main>
  );
}
