import { lazy, Suspense } from 'react';
import { BusinessVertical } from '@belleza-ya/shared';
import { BarberClientPage, BarberPortalShell } from './barberia/index.js';
import { MaintenanceScreen } from './components/shared/MaintenanceScreen.js';
import { EsteticaClientPage, EsteticaPortalShell } from './estetica/index.js';
import { useMaintenanceGate } from './hooks/useMaintenanceGate.js';
import { useVerticalRoute } from './hooks/useVerticalRoute.js';
import { ClientReviewPage } from './pages/ClientReviewPage.js';
import { resolveVerticalPreset } from './services/vertical-presets.js';

const BarberPanelPage = lazy(() =>
  import('./pages/BarberPanelPage.js').then((m) => ({ default: m.BarberPanelPage })),
);

const panelFallback = (
  <div className="mx-auto max-w-5xl px-4 py-12 font-etiqueta text-xs tracking-widest text-suave uppercase">
    Cargando panel...
  </div>
);

interface VerticalPortalAppProps {
  readonly vertical: BusinessVertical;
}

export function VerticalPortalApp({ vertical }: VerticalPortalAppProps) {
  const preset = resolveVerticalPreset(vertical);
  const { route, navigate } = useVerticalRoute();
  const gate = useMaintenanceGate();

  // Hard Route Gating (Rule 28): never mount operational routes, headers, or data while checking or paused.
  if (gate.maintenance?.active) {
    return (
      <MaintenanceScreen
        preset={preset}
        status={gate.maintenance}
        retrying={gate.checking}
        onRetry={() => void gate.recheck()}
      />
    );
  }
  if (gate.checking) {
    return (
      <main
        id="main"
        className={`flex min-h-screen items-center justify-center px-4 font-etiqueta text-xs tracking-widest uppercase ${
          vertical === BusinessVertical.NAILS_BEAUTY
            ? 'bg-[#F8F5F0] text-[#5A524C]'
            : 'bg-[#08090C] text-[#A6ACB8]'
        }`}
      >
        Verificando disponibilidad del servicio...
      </main>
    );
  }

  if (vertical === BusinessVertical.NAILS_BEAUTY) {
    if (route.view === 'review' && route.reviewToken) {
      return (
        <EsteticaPortalShell preset={preset} currentView="client" tenant={null}>
          <ClientReviewPage preset={preset} token={route.reviewToken} onBackToBooking={navigate} />
        </EsteticaPortalShell>
      );
    }
    if (route.view === 'client') {
      return <EsteticaClientPage preset={preset} routeSlug={route.tenantSlug} onNavigate={navigate} />;
    }
    return (
      <EsteticaPortalShell preset={preset} currentView="panel" tenant={null} wide>
        <Suspense fallback={panelFallback}>
          <BarberPanelPage preset={preset} scopedSlug={route.tenantSlug} embeddedInMain />
        </Suspense>
      </EsteticaPortalShell>
    );
  }

  return (
    <BarberPortalShell preset={preset} currentView={route.view === 'panel' ? 'panel' : 'client'}>
      {route.view === 'review' && route.reviewToken ? (
        <ClientReviewPage preset={preset} token={route.reviewToken} onBackToBooking={navigate} />
      ) : route.view === 'client' ? (
        <BarberClientPage preset={preset} routeSlug={route.tenantSlug} onNavigate={navigate} />
      ) : (
        <Suspense fallback={panelFallback}>
          <BarberPanelPage preset={preset} scopedSlug={route.tenantSlug} />
        </Suspense>
      )}
    </BarberPortalShell>
  );
}
