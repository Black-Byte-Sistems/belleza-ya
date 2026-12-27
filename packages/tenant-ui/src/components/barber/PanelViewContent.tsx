import type { AppointmentDto, AuthSessionDto } from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import { resolvePanelView, type PanelView } from '../../services/panel-nav.js';
import type { BarberWorkspaceData, VerticalCopyPreset } from '../../types/index.js';
import { AssetsSection } from './AssetsSection.js';
import { AutomationsPanel } from './AutomationsPanel.js';
import { BarberAgendaList } from './BarberAgendaList.js';
import { BusinessHub } from './BusinessHub.js';
import { CashSummaryPanel } from './CashSummaryPanel.js';
import { ChairBlockForm } from './ChairBlockForm.js';
import { DailyRosterPanel } from './DailyRosterPanel.js';
import { ExpensesSection } from './ExpensesSection.js';
import { PanelKpiStrip } from './PanelKpiStrip.js';
import { StaffPhotoPromptStudio } from './StaffPhotoPromptStudio.js';
import { SuppliesSection } from './SuppliesSection.js';
import { TenantCatalogSection } from './TenantCatalogSection.js';
import { TenantSettingsPanel } from './TenantSettingsPanel.js';

interface PanelViewContentProps {
  readonly view: PanelView;
  readonly preset: VerticalCopyPreset;
  readonly session: AuthSessionDto;
  readonly workspace: BarberWorkspaceData;
  readonly onOpenView: (view: PanelView) => void;
  readonly onStartCheckout: (appointment: AppointmentDto) => void;
  /** Runs a one-tap action and shows its error in the panel instead of losing it. */
  readonly onAction: (work: () => Promise<unknown>) => Promise<void>;
}

export function PanelViewContent({
  view,
  preset,
  session,
  workspace,
  onOpenView,
  onStartCheckout,
  onAction,
}: PanelViewContentProps) {
  const { user } = session;
  const { tenantId } = user;
  const ops = workspace.internalOps;

  if (resolvePanelView(user.role, view).view !== view) return null;

  switch (view) {
    case 'agenda':
      return (
        <BarberAgendaList
          preset={preset}
          user={user}
          roster={workspace.roster}
          appointments={workspace.appointments}
          loyaltyByPhone={workspace.loyaltyByPhone}
          summary={
            <PanelKpiStrip
              user={user}
              appointments={workspace.appointments}
              cashSummary={workspace.cashSummary}
              onOpenCash={() => onOpenView('cash')}
            />
          }
          onStartCheckout={onStartCheckout}
          onUpdateStatus={(appointmentId, status) =>
            onAction(() => apiClient.updateAppointmentStatus(session, { tenantId, appointmentId, status }))
          }
        />
      );
    case 'cash':
      return <CashSummaryPanel preset={preset} user={user} summary={workspace.cashSummary} />;
    case 'blocks':
      return (
        <ChairBlockForm
          preset={preset}
          user={user}
          roster={workspace.roster}
          blocks={workspace.blocks}
          onCreateBlock={async (input) => { await apiClient.createChairBlock(session, input); }}
          onDeleteBlock={(blockId) => onAction(() => apiClient.deleteChairBlock(session, blockId))}
        />
      );
    case 'photo':
      return (
        <StaffPhotoPromptStudio
          preset={preset}
          user={user}
          tenant={workspace.tenant}
          roster={workspace.roster}
          onSaveProfile={(payload) => apiClient.updateStaffProfile(session, payload)}
        />
      );
    case 'roster':
      return (
        <DailyRosterPanel
          preset={preset}
          tenantId={tenantId}
          viewerRole={user.role}
          roster={workspace.roster}
          onUpdateRoster={(input) => onAction(() => apiClient.updateDailyRoster(session, input))}
          onChangeRole={(staffId, role) => onAction(() => apiClient.updateStaffRole(session, staffId, role))}
        />
      );
    case 'business':
      return <BusinessHub preset={preset} workspace={workspace} onOpen={onOpenView} />;
    case 'catalog':
      return (
        <TenantCatalogSection
          services={workspace.services}
          products={workspace.products}
          onCreateCatalogItem={async (item) => { await apiClient.createCatalogItem(session, item); }}
          onUpdateCatalogItem={async (id, patch) => { await apiClient.updateCatalogItem(session, id, patch); }}
          onDeleteCatalogItem={(id) => onAction(() => apiClient.deleteCatalogItem(session, id))}
        />
      );
    case 'supplies':
      return ops && (
        <SuppliesSection
          vertical={preset.vertical}
          supplies={ops.supplies}
          onAdjustStock={(id, delta) => onAction(() => apiClient.adjustSupplyStock(session, id, delta))}
          onCreateSupply={async (payload) => { await apiClient.createSupply(session, payload); }}
          onUpdateSupply={async (id, payload) => { await apiClient.updateSupply(session, id, payload); }}
          onDeleteSupply={(id) => onAction(() => apiClient.deleteSupply(session, id))}
        />
      );
    case 'assets':
      return ops && (
        <AssetsSection
          vertical={preset.vertical}
          assets={ops.assets}
          totalValueCents={ops.summary.totalAssetValueCents}
          onUpdateCondition={(id, condition) => onAction(() => apiClient.updateAssetCondition(session, id, condition))}
          onCreateAsset={async (payload) => { await apiClient.createAsset(session, payload); }}
          onUpdateAsset={async (id, payload) => { await apiClient.updateAsset(session, id, payload); }}
          onDeleteAsset={(id) => onAction(() => apiClient.deleteAsset(session, id))}
        />
      );
    case 'expenses':
      return ops && (
        <ExpensesSection
          expenses={ops.expenses}
          pendingCents={ops.summary.pendingExpensesCents}
          onToggleStatus={(id, status) => onAction(() => apiClient.updateExpenseStatus(session, id, status))}
          onCreateExpense={async (payload) => { await apiClient.createExpense(session, payload); }}
          onUpdateExpense={async (id, payload) => { await apiClient.updateExpense(session, id, payload); }}
          onDeleteExpense={(id) => onAction(() => apiClient.deleteExpense(session, id))}
        />
      );
    case 'reviews':
      return (
        <AutomationsPanel
          tenant={workspace.tenant}
          reviewsSummary={workspace.reviewsSummary}
          automationSummary={workspace.automationSummary}
          onRunAutomations={async () => { await apiClient.runAutomations(session); }}
        />
      );
    case 'settings':
      return (
        <TenantSettingsPanel
          preset={preset}
          tenant={workspace.tenant}
          onUpdateSettings={async (patch) => { await apiClient.updateTenantSettings(session, patch); }}
        />
      );
    default:
      return null;
  }
}
