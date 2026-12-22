export { VerticalPortalApp } from './VerticalPortalApp.js';
export { BarberPanelPage } from './pages/BarberPanelPage.js';
export { BarberClientPage, BarberPortalShell } from './barberia/index.js';
export { EsteticaClientPage, EsteticaPortalShell } from './estetica/index.js';
export { apiClient } from './services/api-client.js';
export {
  BARBER_VERTICAL_PRESET,
  NAILS_VERTICAL_PRESET,
  applyTenantBrandingToDocument,
  resolveVerticalPreset,
} from './services/vertical-presets.js';
export { useVerticalRoute, resolveVerticalRoute, parseVerticalRoute, navigateToVerticalHash } from './hooks/useVerticalRoute.js';
export { extractSubdomainTenantSlug, buildTenantBioUrl } from './services/tenant-links.js';
export { usePwaInstall } from './hooks/usePwaInstall.js';
export { detectDevicePlatform, resolveInstallTargets, describePlatformLabel, type DevicePlatform, type PlatformInstallTargets } from './services/install-platform.js';
export { computeNicheCameraTransform, IDENTITY_CAMERA, type CameraTransform, type RectBox } from './hooks/useNicheCamera.js';
export { SpecialistNicheStage } from './components/client/SpecialistNicheStage.js';
export { TenantProductStorefront } from './components/client/TenantProductStorefront.js';
export { getPanelSections, resolvePanelView } from './services/panel-nav.js';
export { buildMonthGrid, buildWeek, shiftDateKey, formatSelectedDayHeading } from './services/calendar-grid.js';
export { MaintenanceScreen } from './components/shared/MaintenanceScreen.js';
export { useMaintenanceGate } from './hooks/useMaintenanceGate.js';
export { setAppBaseUrl, getAppBaseUrl, resolvePublicAssetUrl, stripAppBasePath } from './services/asset-url.js';
export type * from './types/index.js';
