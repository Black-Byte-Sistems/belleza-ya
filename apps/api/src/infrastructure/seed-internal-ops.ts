import {
  AssetCondition,
  BusinessVertical,
  ExpenseCategory,
  ExpenseStatus,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantPublicSummary,
  type TenantSupplyDto,
} from '@belleza-ya/shared';

function offsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildInitialApiInternalOps(tenants: readonly TenantPublicSummary[]): {
  supplies: TenantSupplyDto[];
  assets: TenantAssetDto[];
  expenses: TenantExpenseDto[];
} {
  const TENANT_ESQUINA = tenants.find((t) => t.vertical === BusinessVertical.BARBER)?.id ?? '';
  const TENANT_LUNA = tenants.find((t) => t.vertical === BusinessVertical.NAILS_BEAUTY)?.id ?? '';
  const nowIso = new Date().toISOString();
  const supplies: TenantSupplyDto[] = [
    { id: 'sup-esq-1', tenantId: TENANT_ESQUINA, name: 'Talco barbería profesional', unit: 'frascos', stockQuantity: 1, minStockThreshold: 2, lowStockAlert: true, notes: 'Pedir esta semana', updatedAtIso: nowIso },
    { id: 'sup-esq-2', tenantId: TENANT_ESQUINA, name: 'Cuchillas doble filo (caja x100)', unit: 'cajas', stockQuantity: 2, minStockThreshold: 2, lowStockAlert: true, notes: 'Uso diario en navaja', updatedAtIso: nowIso },
    { id: 'sup-esq-3', tenantId: TENANT_ESQUINA, name: 'Aceite lubricante para máquinas', unit: 'frascos', stockQuantity: 3, minStockThreshold: 2, lowStockAlert: false, notes: 'Cool Care + lubricante', updatedAtIso: nowIso },
    { id: 'sup-esq-4', tenantId: TENANT_ESQUINA, name: 'Cuelleros / papel cuello', unit: 'rollos', stockQuantity: 1, minStockThreshold: 3, lowStockAlert: true, notes: 'Queda 1 rollo abierto', updatedAtIso: nowIso },
    { id: 'sup-esq-5', tenantId: TENANT_ESQUINA, name: 'Esponjas para textura y afro', unit: 'und', stockQuantity: 4, minStockThreshold: 2, lowStockAlert: false, notes: null, updatedAtIso: nowIso },
    { id: 'sup-esq-6', tenantId: TENANT_ESQUINA, name: 'Ponchos / capas de corte', unit: 'und', stockQuantity: 6, minStockThreshold: 4, lowStockAlert: false, notes: 'Lavado diario', updatedAtIso: nowIso },
    { id: 'sup-lun-1', tenantId: TENANT_LUNA, name: 'Acetona pura / removedor', unit: 'litros', stockQuantity: 1, minStockThreshold: 2, lowStockAlert: true, notes: 'Reponer antes del fin de semana', updatedAtIso: nowIso },
    { id: 'sup-lun-2', tenantId: TENANT_LUNA, name: 'Guantes de nitrilo (caja x100)', unit: 'cajas', stockQuantity: 3, minStockThreshold: 2, lowStockAlert: false, notes: 'Talla S y M', updatedAtIso: nowIso },
    { id: 'sup-lun-3', tenantId: TENANT_LUNA, name: 'Limas desechables 100/180', unit: 'paquetes', stockQuantity: 1, minStockThreshold: 3, lowStockAlert: true, notes: 'Consumo alto en Soft Gel', updatedAtIso: nowIso },
    { id: 'sup-lun-4', tenantId: TENANT_LUNA, name: 'Algodón y gasas sin pelusa', unit: 'paquetes', stockQuantity: 4, minStockThreshold: 2, lowStockAlert: false, notes: null, updatedAtIso: nowIso },
  ];

  const assets: TenantAssetDto[] = [
    { id: 'ast-esq-1', tenantId: TENANT_ESQUINA, name: 'Máquina Wahl Magic Clip Cordless', category: 'Máquinas', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Sillas 1–3', estimatedValueCents: 680000_00, lastServiceDate: offsetDateKey(-12), notes: 'Cuchillas alineadas' },
    { id: 'ast-esq-2', tenantId: TENANT_ESQUINA, name: 'Trimmer / Patillera Detailer', category: 'Máquinas', quantity: 2, condition: AssetCondition.MAINTENANCE, assignedStation: 'Silla 2 (Camilo)', estimatedValueCents: 420000_00, lastServiceDate: offsetDateKey(-40), notes: 'Revisar batería y filo' },
    { id: 'ast-esq-3', tenantId: TENANT_ESQUINA, name: 'Espejos verticales con luz LED', category: 'Mobiliario', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Pared principal', estimatedValueCents: 390000_00, lastServiceDate: null, notes: 'Luz cálida 4000K' },
    { id: 'ast-esq-4', tenantId: TENANT_ESQUINA, name: 'Sillas hidráulicas de barbería', category: 'Mobiliario', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Salón principal', estimatedValueCents: 1450000_00, lastServiceDate: offsetDateKey(-30), notes: 'Hidráulicos revisados' },
    { id: 'ast-lun-1', tenantId: TENANT_LUNA, name: 'Lámparas UV/LED 48W', category: 'Equipos', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Mesas 1–3', estimatedValueCents: 210000_00, lastServiceDate: offsetDateKey(-10), notes: null },
    { id: 'ast-lun-2', tenantId: TENANT_LUNA, name: 'Torno / Drill eléctrico 35.000 RPM', category: 'Equipos', quantity: 2, condition: AssetCondition.MAINTENANCE, assignedStation: 'Mesa 2 (Camila)', estimatedValueCents: 380000_00, lastServiceDate: offsetDateKey(-35), notes: 'Cambio de broca cerámica' },
    { id: 'ast-lun-3', tenantId: TENANT_LUNA, name: 'Espejos con aro de luz y esterilizador', category: 'Mobiliario', quantity: 2, condition: AssetCondition.OPERATIONAL, assignedStation: 'Cabina cejas y uñas', estimatedValueCents: 460000_00, lastServiceDate: null, notes: null },
  ];

  const expenses: TenantExpenseDto[] = [
    { id: 'exp-esq-1', tenantId: TENANT_ESQUINA, concept: 'Recibo de energía / luz del local', category: ExpenseCategory.UTILITIES, amountCents: 285000_00, status: ExpenseStatus.PENDING, dueDate: offsetDateKey(3), paidAtIso: null, notes: 'Consumo máquinas, aire y espejos LED' },
    { id: 'exp-esq-2', tenantId: TENANT_ESQUINA, concept: 'Recibo de agua y alcantarillado', category: ExpenseCategory.UTILITIES, amountCents: 98000_00, status: ExpenseStatus.PAID, dueDate: offsetDateKey(-2), paidAtIso: nowIso, notes: 'Lavacabezas y aseo diario' },
    { id: 'exp-esq-3', tenantId: TENANT_ESQUINA, concept: 'Internet fibra óptica Wi-Fi clientes', category: ExpenseCategory.INTERNET, amountCents: 115000_00, status: ExpenseStatus.PENDING, dueDate: offsetDateKey(5), paidAtIso: null, notes: 'Plan 300 Mbps' },
    { id: 'exp-esq-4', tenantId: TENANT_ESQUINA, concept: 'Arriendo mensual local', category: ExpenseCategory.RENT, amountCents: 1850000_00, status: ExpenseStatus.PAID, dueDate: offsetDateKey(-5), paidAtIso: nowIso, notes: 'Local 3 · Calle 70' },
    { id: 'exp-lun-1', tenantId: TENANT_LUNA, concept: 'Recibo de energía / luz estudio', category: ExpenseCategory.UTILITIES, amountCents: 240000_00, status: ExpenseStatus.PENDING, dueDate: offsetDateKey(4), paidAtIso: null, notes: 'Lámparas UV, extractor y luces' },
    { id: 'exp-lun-2', tenantId: TENANT_LUNA, concept: 'Recibo de agua del estudio', category: ExpenseCategory.UTILITIES, amountCents: 84000_00, status: ExpenseStatus.PAID, dueDate: offsetDateKey(-1), paidAtIso: nowIso, notes: 'Zona pedicure spa' },
    { id: 'exp-lun-3', tenantId: TENANT_LUNA, concept: 'Internet Wi-Fi del atelier', category: ExpenseCategory.INTERNET, amountCents: 110000_00, status: ExpenseStatus.PENDING, dueDate: offsetDateKey(6), paidAtIso: null, notes: null },
  ];

  return { supplies, assets, expenses };
}
