import type { BusinessVertical } from '@belleza-ya/shared';
import { PortalShell } from './components/shared/PortalShell.js';
import { useVerticalRoute } from './hooks/useVerticalRoute.js';
import { BarberPanelPage } from './pages/BarberPanelPage.js';
import { ClientBookingPage } from './pages/ClientBookingPage.js';
import { resolveVerticalPreset } from './services/vertical-presets.js';

interface VerticalPortalAppProps {
  readonly vertical: BusinessVertical;
}

export function VerticalPortalApp({ vertical }: VerticalPortalAppProps) {
  const preset = resolveVerticalPreset(vertical);
  const { route, navigate } = useVerticalRoute();

  return (
    <PortalShell preset={preset} currentView={route.view}>
      {route.view === 'client' ? (
        <ClientBookingPage preset={preset} routeSlug={route.tenantSlug} onNavigate={navigate} />
      ) : (
        <BarberPanelPage preset={preset} />
      )}
    </PortalShell>
  );
}
