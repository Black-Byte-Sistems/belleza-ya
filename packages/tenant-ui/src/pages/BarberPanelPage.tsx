import { useEffect, useState } from 'react';
import { BusinessVertical, UserRole, type AppointmentDto } from '@belleza-ya/shared';
import { BarberLoginCard } from '../components/barber/BarberLoginCard.js';
import { CheckoutDrawer } from '../components/barber/CheckoutDrawer.js';
import { DemoRoleSwitchButton } from '../components/barber/DemoRoleQuickAccess.js';
import { BTN_SECONDARY } from '../components/barber/panel-ui.js';
import { PanelNav } from '../components/barber/PanelNav.js';
import { PanelSubNav } from '../components/barber/PanelSubNav.js';
import { PanelTopBar } from '../components/barber/PanelTopBar.js';
import { PanelViewContent } from '../components/barber/PanelViewContent.js';
import { PwaInstallCard } from '../components/barber/PwaInstallCard.js';
import { useBarberWorkspace } from '../hooks/useBarberWorkspace.js';
import { usePanelView } from '../hooks/usePanelView.js';
import { apiClient } from '../services/api-client.js';
import { getPanelSections, resolvePanelView } from '../services/panel-nav.js';
import { applyTenantBrandingToDocument } from '../services/vertical-presets.js';
import type { DemoCredentialHint, VerticalCopyPreset } from '../types/index.js';

interface BarberPanelPageProps {
  readonly preset: VerticalCopyPreset;
  readonly scopedSlug?: string | null | undefined;
  readonly embeddedInMain?: boolean | undefined;
}

export function BarberPanelPage({ preset, scopedSlug, embeddedInMain = false }: BarberPanelPageProps) {
  const { session, workspace, mode, notice, retry, runAction, authenticate, logout } = useBarberWorkspace(preset.vertical);
  const { view: requestedView, openView, resetView } = usePanelView();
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
      resetView();
      setCheckoutTarget(null);
    } finally {
      setSwitchingRole(false);
    }
  };

  const isOwner = session?.user.role === UserRole.OWNER;
  const ownerLabel = preset.vertical === BusinessVertical.NAILS_BEAUTY ? 'Dueña' : 'Dueño';
  const { section, view } = resolvePanelView(isOwner, requestedView);

  const Wrapper = embeddedInMain ? 'div' : 'main';
  const wrapperClass = embeddedInMain
    ? 'mx-auto w-full max-w-6xl space-y-5'
    : 'mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6';

  return (
    <Wrapper id={embeddedInMain ? undefined : 'main'} tabIndex={embeddedInMain ? undefined : -1} className={wrapperClass}>
      {session ? (
        <PanelTopBar
          compact={view !== 'agenda'}
          user={session.user}
          businessName={workspace?.tenant.businessName ?? session.user.businessName}
          roleLabel={isOwner ? ownerLabel : preset.specialistSingular}
          mode={mode}
          roleSwitch={workspace && (
            <DemoRoleSwitchButton
              mode={mode}
              preset={preset}
              tenantSlug={workspace.tenant.slug}
              currentRole={session.user.role}
              switching={switchingRole}
              onSwitch={(cred) => void handleQuickRoleSwitch(cred)}
            />
          )}
          onResetDemo={() => apiClient.resetDemo()}
          onLogout={() => {
            logout();
            resetView();
          }}
        />
      ) : (
        <h1 className="panel-title font-display text-3xl leading-none text-crema sm:text-4xl">{preset.panelDefaultTitle}</h1>
      )}

      {notice && (
        <div role="alert" className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neon-rojo bg-panel px-4 py-3">
          <p className="text-sm font-semibold text-crema">{notice}</p>
          {session && <button type="button" onClick={retry} className={BTN_SECONDARY}>Actualizar</button>}
        </div>
      )}

      {!session && (
        <BarberLoginCard
          preset={preset}
          mode={mode}
          scopedSlug={scopedSlug}
          onAuthenticated={(auth) => {
            authenticate(auth);
            resetView();
          }}
        />
      )}

      {session && workspace && (
        <div className="lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-8">
          <PanelNav sections={getPanelSections(isOwner)} activeSection={section.id} onOpen={openView} />
          <div className="min-w-0 space-y-5">
            <PanelSubNav section={section} view={view} onOpen={openView} />
            <PanelViewContent
              key={`${session.user.id}-${view}`}
              view={view}
              preset={preset}
              session={session}
              workspace={workspace}
              onOpenView={openView}
              onStartCheckout={setCheckoutTarget}
              onAction={runAction}
            />
            {section.id === 'profile' && <PwaInstallCard preset={preset} />}
          </div>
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
      )}
    </Wrapper>
  );
}
