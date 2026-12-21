import {
  AppointmentStatus,
  UserRole,
  type AppointmentDto,
  type AuthSessionDto,
} from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import type { BarberWorkspaceData, VerticalCopyPreset } from '../../types/index.js';
import { AutomationsPanel } from './AutomationsPanel.js';
import { BarberAgendaList } from './BarberAgendaList.js';
import { CashSummaryPanel } from './CashSummaryPanel.js';
import { ChairBlockForm } from './ChairBlockForm.js';
import { DailyRosterPanel } from './DailyRosterPanel.js';
import { InternalOpsPanel } from './InternalOpsPanel.js';
import { StaffPhotoPromptStudio } from './StaffPhotoPromptStudio.js';
import { TenantSettingsPanel } from './TenantSettingsPanel.js';

export type PanelTabId =
  | 'agenda'
  | 'roster'
  | 'blocks'
  | 'cash'
  | 'ops'
  | 'photo'
  | 'automations'
  | 'settings';

interface PanelTabContentProps {
  readonly activeTab: PanelTabId;
  readonly preset: VerticalCopyPreset;
  readonly session: AuthSessionDto;
  readonly workspace: BarberWorkspaceData;
  readonly onStartCheckout: (appointment: AppointmentDto) => void;
  /** Runs a one-tap action and shows its error in the panel instead of losing it. */
  readonly onAction: (work: () => Promise<unknown>) => Promise<void>;
}

export function PanelTabContent({
  activeTab,
  preset,
  session,
  workspace,
  onStartCheckout,
  onAction,
}: PanelTabContentProps) {
  const isOwner = session.user.role === UserRole.OWNER;

  switch (activeTab) {
    case 'agenda':
      return (
        <BarberAgendaList
          preset={preset}
          user={session.user}
          roster={workspace.roster}
          appointments={workspace.appointments}
          loyaltyByPhone={workspace.loyaltyByPhone}
          onStartCheckout={onStartCheckout}
          onUpdateStatus={(appointmentId, status: AppointmentStatus) =>
            onAction(() => apiClient.updateAppointmentStatus(session, {
              tenantId: session.user.tenantId,
              appointmentId,
              status,
            }))
          }
        />
      );
    case 'roster':
      return isOwner ? (
        <DailyRosterPanel
          preset={preset}
          tenantId={session.user.tenantId}
          roster={workspace.roster}
          onUpdateRoster={(input) => onAction(() => apiClient.updateDailyRoster(session, input))}
        />
      ) : null;
    case 'blocks':
      return (
        <ChairBlockForm
          preset={preset}
          user={session.user}
          roster={workspace.roster}
          blocks={workspace.blocks}
          onCreateBlock={(input) => onAction(() => apiClient.createChairBlock(session, input))}
          onDeleteBlock={(blockId) => onAction(() => apiClient.deleteChairBlock(session, blockId))}
        />
      );
    case 'cash':
      return (
        <CashSummaryPanel
          preset={preset}
          user={session.user}
          summary={workspace.cashSummary}
          products={workspace.products}
        />
      );
    case 'ops':
      return isOwner && workspace.internalOps ? (
        <InternalOpsPanel
          vertical={preset.vertical}
          operations={workspace.internalOps}
          onAdjustSupply={(id, delta) => onAction(() => apiClient.adjustSupplyStock(session, id, delta))}
          onCreateSupply={async (payload) => { await apiClient.createSupply(session, payload); }}
          onUpdateSupply={async (id, payload) => { await apiClient.updateSupply(session, id, payload); }}
          onDeleteSupply={async (id) => { await apiClient.deleteSupply(session, id); }}
          onUpdateAssetCondition={(id, condition) => onAction(() => apiClient.updateAssetCondition(session, id, condition))}
          onCreateAsset={async (payload) => { await apiClient.createAsset(session, payload); }}
          onUpdateAsset={async (id, payload) => { await apiClient.updateAsset(session, id, payload); }}
          onDeleteAsset={async (id) => { await apiClient.deleteAsset(session, id); }}
          onToggleExpenseStatus={(id, status) => onAction(() => apiClient.updateExpenseStatus(session, id, status))}
          onCreateExpense={async (payload) => { await apiClient.createExpense(session, payload); }}
          onUpdateExpense={async (id, payload) => { await apiClient.updateExpense(session, id, payload); }}
          onDeleteExpense={async (id) => { await apiClient.deleteExpense(session, id); }}
        />
      ) : null;
    case 'photo':
      return (
        <StaffPhotoPromptStudio
          preset={preset}
          user={session.user}
          tenant={workspace.tenant}
          roster={workspace.roster}
          onSaveProfile={(payload) => apiClient.updateStaffProfile(session, payload)}
        />
      );
    case 'automations':
      return isOwner ? (
        <AutomationsPanel
          tenant={workspace.tenant}
          reviewsSummary={workspace.reviewsSummary}
          automationSummary={workspace.automationSummary}
          onRunAutomations={async () => {
            await apiClient.runAutomations(session);
          }}
        />
      ) : null;
    case 'settings':
      return isOwner ? (
        <TenantSettingsPanel
          preset={preset}
          tenant={workspace.tenant}
          services={workspace.services}
          products={workspace.products}
          onUpdateSettings={async (patch) => { await apiClient.updateTenantSettings(session, patch); }}
          onCreateCatalogItem={async (item) => { await apiClient.createCatalogItem(session, item); }}
          onUpdateCatalogItem={async (id, patch) => { await apiClient.updateCatalogItem(session, id, patch); }}
          onDeleteCatalogItem={async (id) => { await apiClient.deleteCatalogItem(session, id); }}
        />
      ) : null;
  }
}
