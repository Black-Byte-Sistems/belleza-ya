import { useEffect, useState } from 'react';
import { BusinessVertical, UserRole, type AppointmentDto } from '@belleza-ya/shared';
import { BarberLoginCard } from '../components/barber/BarberLoginCard.js';
import { CheckoutDrawer } from '../components/barber/CheckoutDrawer.js';
import { DemoRoleSwitchButton } from '../components/barber/DemoRoleQuickAccess.js';
import { PanelKpiStrip } from '../components/barber/PanelKpiStrip.js';
import { PanelTabBar } from '../components/barber/PanelTabBar.js';
import { PanelTabContent, type PanelTabId } from '../components/barber/PanelTabContent.js';
import { PwaInstallCard } from '../components/barber/PwaInstallCard.js';
import { StatusBadge } from '../components/shared/StatusBadge.js';
import { useBarberWorkspace } from '../hooks/useBarberWorkspace.js';
import { apiClient } from '../services/api-client.js';
import { applyTenantBrandingToDocument } from '../services/vertical-presets.js';
import type { DemoCredentialHint, VerticalCopyPreset } from '../types/index.js';

interface BarberPanelPageProps {
  readonly preset: VerticalCopyPreset;
  readonly scopedSlug?: string | null | undefined;
  readonly embeddedInMain?: boolean | undefined;
}

export function BarberPanelPage({ preset, scopedSlug, embeddedInMain = false }: BarberPanelPageProps) {
  const { session, workspace, mode, notice, retry, runAction, authenticate, logout } = useBarberWorkspace(preset.vertical);
  const [activeTab, setActiveTab] = useState<PanelTabId>('agenda');
  const [checkoutTarget, setCheckoutTarget] = useState<AppointmentDto | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);

  useEffect(() => {
    applyTenantBrandingToDocument(workspace?.tenant.branding);
  }, [workspace?.tenant.branding]);

  const handleQuickRoleSwitch = async (cred: DemoCredentialHint): Promise<void> => {
    setSwitchingRole(true);
    try {
      const next = await apiClient.login({ tenantSlug: cred.tenantSlug, email: cred.email, password: cred.password });
      authenticate(next);
      setActiveTab('agenda');
      setCheckoutTarget(null);
    } finally {
      setSwitchingRole(false);
    }
  };

  const isOwner = session?.user.role === UserRole.OWNER;
  const ownerLabel = preset.vertical === BusinessVertical.NAILS_BEAUTY ? 'Dueña · Admin' : 'Dueño · Admin';
  const tabs: { id: PanelTabId; label: string }[] = [
    { id: 'agenda', label: 'Agenda' },
    ...(isOwner ? [{ id: 'roster' as const, label: preset.rosterTabLabel }] : []),
    { id: 'blocks', label: 'Bloqueos' },
    { id: 'cash', label: isOwner ? 'Caja y nómina' : 'Mis comisiones' },
    ...(isOwner ? [{ id: 'ops' as const, label: 'Insumos y gastos' }] : []),
    { id: 'photo', label: 'Mi foto e IA' },
    ...(isOwner ? [{ id: 'automations' as const, label: 'Reseñas y avisos' }] : []),
    ...(isOwner ? [{ id: 'settings' as const, label: 'Marca y servicios' }] : []),
  ];

  const Wrapper = embeddedInMain ? 'div' : 'main';
  const wrapperClass = embeddedInMain
    ? 'mx-auto w-full max-w-5xl space-y-6'
    : 'mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6';

  return (
    <Wrapper id={embeddedInMain ? undefined : 'main'} tabIndex={embeddedInMain ? undefined : -1} className={wrapperClass}>
      <header className="flex flex-col gap-4 border-b border-linea pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">{preset.panelEyebrow}</p>
          <h1 className="mt-1 font-display text-4xl leading-none text-crema uppercase sm:text-5xl">
            {workspace?.tenant.businessName ?? session?.user.businessName ?? preset.panelDefaultTitle}
          </h1>
          {session && (
            <p className="mt-1.5 text-sm text-suave">
              Sesión: <strong className="text-crema">{session.user.fullName}</strong> (
              {isOwner ? ownerLabel : preset.specialistSingular})
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge mode={mode} onResetDemo={() => apiClient.resetDemo()} />
          {session && workspace && (
            <DemoRoleSwitchButton
              mode={mode}
              preset={preset}
              tenantSlug={workspace.tenant.slug}
              currentRole={session.user.role}
              switching={switchingRole}
              onSwitch={(cred) => {
                void handleQuickRoleSwitch(cred);
              }}
            />
          )}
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

      {notice && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neon-rojo/60 bg-neon-rojo/15 px-4 py-3">
          <p className="text-sm text-crema">{notice}</p>
          {session && (
            <button type="button" onClick={retry} className="min-h-[44px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel px-4 text-sm font-semibold text-crema hover:border-acento">
              Actualizar
            </button>
          )}
        </div>
      )}

      {!session ? (
        <div className="pt-4">
          <BarberLoginCard
            preset={preset}
            mode={mode}
            scopedSlug={scopedSlug}
            onAuthenticated={(auth) => {
              authenticate(auth);
              setActiveTab('agenda');
            }}
          />
        </div>
      ) : (
        workspace && (
          <div className="space-y-5">
            <PwaInstallCard preset={preset} />
            <PanelKpiStrip
              vertical={preset.vertical}
              user={session.user}
              appointments={workspace.appointments}
              cashSummary={workspace.cashSummary}
            />
            <PanelTabBar tabs={tabs} activeTab={activeTab} onSelect={setActiveTab} />
            <PanelTabContent
              activeTab={activeTab}
              preset={preset}
              session={session}
              workspace={workspace}
              onStartCheckout={setCheckoutTarget}
              onAction={runAction}
            />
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
              onConfirm={async (input) => {
                await apiClient.checkoutAppointment(session, input);
              }}
            />
          </div>
        )
      )}
    </Wrapper>
  );
}
