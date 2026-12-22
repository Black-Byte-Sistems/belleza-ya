import { useState } from 'react';
import type {
  AssetCondition,
  BusinessVertical,
  CreateAssetPayload,
  CreateExpensePayload,
  CreateSupplyPayload,
  ExpenseStatus,
  InternalOperationsDto,
  UpdateAssetPayload,
  UpdateExpensePayload,
  UpdateSupplyPayload,
} from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';
import { AssetsSection } from './AssetsSection.js';
import { ExpensesSection } from './ExpensesSection.js';
import { SuppliesSection } from './SuppliesSection.js';

type OpsSubTab = 'supplies' | 'assets' | 'expenses';

interface InternalOpsPanelProps {
  readonly vertical: BusinessVertical;
  readonly operations: InternalOperationsDto;
  readonly onAdjustSupply: (supplyId: string, delta: number) => Promise<void>;
  readonly onCreateSupply: (payload: CreateSupplyPayload) => Promise<void>;
  readonly onUpdateSupply: (supplyId: string, payload: UpdateSupplyPayload) => Promise<void>;
  readonly onDeleteSupply: (supplyId: string) => Promise<void>;
  readonly onUpdateAssetCondition: (assetId: string, condition: AssetCondition) => Promise<void>;
  readonly onCreateAsset: (payload: CreateAssetPayload) => Promise<void>;
  readonly onUpdateAsset: (assetId: string, payload: UpdateAssetPayload) => Promise<void>;
  readonly onDeleteAsset: (assetId: string) => Promise<void>;
  readonly onToggleExpenseStatus: (expenseId: string, nextStatus: ExpenseStatus) => Promise<void>;
  readonly onCreateExpense: (payload: CreateExpensePayload) => Promise<void>;
  readonly onUpdateExpense: (expenseId: string, payload: UpdateExpensePayload) => Promise<void>;
  readonly onDeleteExpense: (expenseId: string) => Promise<void>;
}

export function InternalOpsPanel({
  vertical,
  operations,
  onAdjustSupply,
  onCreateSupply,
  onUpdateSupply,
  onDeleteSupply,
  onUpdateAssetCondition,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAsset,
  onToggleExpenseStatus,
  onCreateExpense,
  onUpdateExpense,
  onDeleteExpense,
}: InternalOpsPanelProps) {
  const [subTab, setSubTab] = useState<OpsSubTab>('supplies');
  const { summary } = operations;

  const subTabs: readonly { id: OpsSubTab; label: string; count: number }[] = [
    { id: 'supplies', label: 'Insumos internos', count: operations.supplies.length },
    { id: 'assets', label: 'Equipos y mobiliario', count: operations.assets.length },
    { id: 'expenses', label: 'Recibos y gastos', count: operations.expenses.length },
  ];

  return (
    <section className="space-y-5 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Insumos, equipos y recibos">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <span className="font-etiqueta text-xs tracking-widest text-acento-texto uppercase">
            Solo dueño · Operación interna del local
          </span>
          <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
            Insumos, equipos y recibos
          </h2>
        </div>
        <span className="font-etiqueta text-xs text-suave">
          Activos estimados: <strong className="text-crema">{formatCop(summary.totalAssetValueCents)}</strong>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className={`rounded-xl border p-3.5 ${summary.lowSuppliesCount > 0 ? 'border-neon-rojo/60 bg-neon-rojo/10' : 'border-linea bg-panel-2'}`}>
          <span className="font-etiqueta text-xs text-suave uppercase">Insumos en alerta</span>
          <p className={`mt-1 font-display text-3xl tabular-nums ${summary.lowSuppliesCount > 0 ? 'text-neon-rojo' : 'text-crema'}`}>
            {summary.lowSuppliesCount}
          </p>
        </div>
        <div className={`rounded-xl border p-3.5 ${summary.assetsNeedingAttentionCount > 0 ? 'border-acento/60 bg-acento/10' : 'border-linea bg-panel-2'}`}>
          <span className="font-etiqueta text-xs text-suave uppercase">Equipos por revisar</span>
          <p className={`mt-1 font-display text-3xl tabular-nums ${summary.assetsNeedingAttentionCount > 0 ? 'text-acento-texto' : 'text-crema'}`}>
            {summary.assetsNeedingAttentionCount}
          </p>
        </div>
        <div className="rounded-xl border border-linea bg-panel-2 p-3.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Recibos pendientes</span>
          <p className="mt-1 font-display text-xl text-crema tabular-nums min-[360px]:text-2xl sm:text-3xl">
            {formatCop(summary.pendingExpensesCents)}
          </p>
        </div>
        <div className="rounded-xl border border-linea bg-panel-2 p-3.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Pagado en gastos</span>
          <p className="mt-1 font-display text-xl text-neon-azul tabular-nums min-[360px]:text-2xl sm:text-3xl">
            {formatCop(summary.paidExpensesCents)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="tablist" aria-label="Bloques de control interno">
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border px-3.5 font-etiqueta text-xs uppercase transition-colors ${
                active
                  ? 'border-acento bg-acento font-bold text-tinta'
                  : 'border-linea-fuerte bg-panel-2 text-crema hover:border-acento/60'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? 'bg-tinta/15 text-tinta' : 'bg-panel text-suave'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {subTab === 'supplies' && (
        <SuppliesSection
          vertical={vertical}
          supplies={operations.supplies}
          onAdjustStock={onAdjustSupply}
          onCreateSupply={onCreateSupply}
          onUpdateSupply={onUpdateSupply}
          onDeleteSupply={onDeleteSupply}
        />
      )}
      {subTab === 'assets' && (
        <AssetsSection
          vertical={vertical}
          assets={operations.assets}
          onUpdateCondition={onUpdateAssetCondition}
          onCreateAsset={onCreateAsset}
          onUpdateAsset={onUpdateAsset}
          onDeleteAsset={onDeleteAsset}
        />
      )}
      {subTab === 'expenses' && (
        <ExpensesSection
          expenses={operations.expenses}
          onToggleStatus={onToggleExpenseStatus}
          onCreateExpense={onCreateExpense}
          onUpdateExpense={onUpdateExpense}
          onDeleteExpense={onDeleteExpense}
        />
      )}
    </section>
  );
}
