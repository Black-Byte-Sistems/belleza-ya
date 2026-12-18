export { VerticalPortalApp } from './VerticalPortalApp.js';
export { BarberPanelPage } from './pages/BarberPanelPage.js';
export { ClientBookingPage } from './pages/ClientBookingPage.js';
export { apiClient } from './services/api-client.js';
export {
  BARBER_VERTICAL_PRESET,
  NAILS_VERTICAL_PRESET,
  applyTenantBrandingToDocument,
  resolveVerticalPreset,
} from './services/vertical-presets.js';
export { useVerticalRoute, parseVerticalRoute, navigateToVerticalHash } from './hooks/useVerticalRoute.js';
export type * from './types/index.js';
