import {
  AssetCondition,
  ExpenseCategory,
  ExpenseStatus,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantSupplyDto,
} from '@belleza-ya/shared';
import { shiftDateKey } from './calendar-grid.js';

export function buildPreviewInternalOpsSeed(today: string): {
  supplies: TenantSupplyDto[];
  assets: TenantAssetDto[];
  expenses: TenantExpenseDto[];
} {
  const nowIso = new Date().toISOString();

  const supplies: TenantSupplyDto[] = [
    { id: 'ps-esq-1', tenantId: 't-esquina', name: 'Talco barbería profesional', unit: 'frascos', stockQuantity: 1, minStockThreshold: 2, lowStockAlert: true, notes: 'Pedir esta semana', updatedAtIso: nowIso },
    { id: 'ps-esq-2', tenantId: 't-esquina', name: 'Cuchillas doble filo (caja x100)', unit: 'cajas', stockQuantity: 2, minStockThreshold: 2, lowStockAlert: true, notes: 'Consumo diario en navaja', updatedAtIso: nowIso },
    { id: 'ps-esq-3', tenantId: 't-esquina', name: 'Aceite lubricante para máquinas', unit: 'frascos', stockQuantity: 3, minStockThreshold: 2, lowStockAlert: false, notes: 'Cool Care + lubricante', updatedAtIso: nowIso },
    { id: 'ps-esq-4', tenantId: 't-esquina', name: 'Cuelleros / papel cuello', unit: 'rollos', stockQuantity: 1, minStockThreshold: 3, lowStockAlert: true, notes: 'Queda solo 1 rollo', updatedAtIso: nowIso },
    { id: 'ps-esq-5', tenantId: 't-esquina', name: 'Esponjas para textura y afro', unit: 'und', stockQuantity: 4, minStockThreshold: 2, lowStockAlert: false, notes: null, updatedAtIso: nowIso },
    { id: 'ps-esq-6', tenantId: 't-esquina', name: 'Ponchos / capas de corte', unit: 'und', stockQuantity: 6, minStockThreshold: 4, lowStockAlert: false, notes: 'Lavado diario', updatedAtIso: nowIso },
    { id: 'ps-real-1', tenantId: 't-real', name: 'Talco y cuelleros', unit: 'paquetes', stockQuantity: 2, minStockThreshold: 2, lowStockAlert: true, notes: null, updatedAtIso: nowIso },
    { id: 'ps-lun-1', tenantId: 't-luna', name: 'Acetona pura / removedor', unit: 'litros', stockQuantity: 1, minStockThreshold: 2, lowStockAlert: true, notes: 'Reponer antes del sábado', updatedAtIso: nowIso },
    { id: 'ps-lun-2', tenantId: 't-luna', name: 'Guantes de nitrilo (caja x100)', unit: 'cajas', stockQuantity: 3, minStockThreshold: 2, lowStockAlert: false, notes: 'Tallas S y M', updatedAtIso: nowIso },
    { id: 'ps-lun-3', tenantId: 't-luna', name: 'Limas desechables 100/180', unit: 'paquetes', stockQuantity: 1, minStockThreshold: 3, lowStockAlert: true, notes: 'Uso alto en Soft Gel', updatedAtIso: nowIso },
    { id: 'ps-lun-4', tenantId: 't-luna', name: 'Algodón y gasas sin pelusa', unit: 'paquetes', stockQuantity: 4, minStockThreshold: 2, lowStockAlert: false, notes: null, updatedAtIso: nowIso },
    { id: 'ps-lun-5', tenantId: 't-luna', name: 'Gel base y top coat UV', unit: 'frascos', stockQuantity: 2, minStockThreshold: 2, lowStockAlert: true, notes: 'Revisar tono cristal', updatedAtIso: nowIso },
    { id: 'ps-mus-1', tenantId: 't-musa', name: 'Adhesivo pestañas pelo a pelo', unit: 'frascos', stockQuantity: 2, minStockThreshold: 2, lowStockAlert: true, notes: null, updatedAtIso: nowIso },
  ];

  const assets: TenantAssetDto[] = [
    { id: 'pa-esq-1', tenantId: 't-esquina', name: 'Máquina Wahl Magic Clip Cordless', category: 'Máquinas', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Sillas 1–3', estimatedValueCents: 680000_00, lastServiceDate: shiftDateKey(today, -12), notes: 'Cuchillas alineadas' },
    { id: 'pa-esq-2', tenantId: 't-esquina', name: 'Trimmer / Patillera Detailer', category: 'Máquinas', quantity: 2, condition: AssetCondition.MAINTENANCE, assignedStation: 'Silla 2 (Camilo)', estimatedValueCents: 420000_00, lastServiceDate: shiftDateKey(today, -38), notes: 'Revisar batería y filo' },
    { id: 'pa-esq-3', tenantId: 't-esquina', name: 'Espejos verticales con luz LED', category: 'Mobiliario', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Pared principal', estimatedValueCents: 390000_00, lastServiceDate: null, notes: 'Luz cálida 4000K' },
    { id: 'pa-esq-4', tenantId: 't-esquina', name: 'Sillas hidráulicas de barbería', category: 'Mobiliario', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Salón principal', estimatedValueCents: 1450000_00, lastServiceDate: shiftDateKey(today, -25), notes: 'Hidráulicos revisados' },
    { id: 'pa-esq-5', tenantId: 't-esquina', name: 'Secador profesional 2200W', category: 'Equipos', quantity: 2, condition: AssetCondition.OPERATIONAL, assignedStation: 'Estaciones 1 y 2', estimatedValueCents: 260000_00, lastServiceDate: null, notes: null },
    { id: 'pa-lun-1', tenantId: 't-luna', name: 'Lámparas UV/LED 48W', category: 'Equipos', quantity: 3, condition: AssetCondition.OPERATIONAL, assignedStation: 'Mesas 1–3', estimatedValueCents: 210000_00, lastServiceDate: shiftDateKey(today, -10), notes: null },
    { id: 'pa-lun-2', tenantId: 't-luna', name: 'Torno / Drill eléctrico 35.000 RPM', category: 'Equipos', quantity: 2, condition: AssetCondition.MAINTENANCE, assignedStation: 'Mesa 2 (Camila)', estimatedValueCents: 380000_00, lastServiceDate: shiftDateKey(today, -32), notes: 'Cambio de broca cerámica' },
    { id: 'pa-lun-3', tenantId: 't-luna', name: 'Espejos con aro de luz LED', category: 'Mobiliario', quantity: 2, condition: AssetCondition.OPERATIONAL, assignedStation: 'Cabina cejas y maquillaje', estimatedValueCents: 460000_00, lastServiceDate: null, notes: null },
    { id: 'pa-lun-4', tenantId: 't-luna', name: 'Esterilizador autoclave de mesa', category: 'Equipos', quantity: 1, condition: AssetCondition.OPERATIONAL, assignedStation: 'Zona de higiene', estimatedValueCents: 890000_00, lastServiceDate: shiftDateKey(today, -15), notes: 'Ciclo diario verificado' },
  ];

  const expenses: TenantExpenseDto[] = [
    { id: 'pe-esq-1', tenantId: 't-esquina', concept: 'Recibo de energía / luz del local', category: ExpenseCategory.UTILITIES, amountCents: 285000_00, status: ExpenseStatus.PENDING, dueDate: shiftDateKey(today, 3), paidAtIso: null, notes: 'Máquinas, aire y espejos LED' },
    { id: 'pe-esq-2', tenantId: 't-esquina', concept: 'Recibo de agua y alcantarillado', category: ExpenseCategory.UTILITIES, amountCents: 98000_00, status: ExpenseStatus.PAID, dueDate: shiftDateKey(today, -2), paidAtIso: nowIso, notes: 'Lavacabezas y aseo' },
    { id: 'pe-esq-3', tenantId: 't-esquina', concept: 'Internet fibra óptica Wi-Fi clientes', category: ExpenseCategory.INTERNET, amountCents: 115000_00, status: ExpenseStatus.PENDING, dueDate: shiftDateKey(today, 5), paidAtIso: null, notes: 'Plan 300 Mbps' },
    { id: 'pe-esq-4', tenantId: 't-esquina', concept: 'Arriendo mensual del local', category: ExpenseCategory.RENT, amountCents: 1850000_00, status: ExpenseStatus.PAID, dueDate: shiftDateKey(today, -5), paidAtIso: nowIso, notes: 'Local 3 · Calle 70' },
    { id: 'pe-lun-1', tenantId: 't-luna', concept: 'Recibo de energía / luz estudio', category: ExpenseCategory.UTILITIES, amountCents: 240000_00, status: ExpenseStatus.PENDING, dueDate: shiftDateKey(today, 4), paidAtIso: null, notes: 'Lámparas UV, extractor y luces' },
    { id: 'pe-lun-2', tenantId: 't-luna', concept: 'Recibo de agua del estudio', category: ExpenseCategory.UTILITIES, amountCents: 84000_00, status: ExpenseStatus.PAID, dueDate: shiftDateKey(today, -1), paidAtIso: nowIso, notes: 'Zona pedicure spa' },
    { id: 'pe-lun-3', tenantId: 't-luna', concept: 'Internet Wi-Fi del atelier', category: ExpenseCategory.INTERNET, amountCents: 110000_00, status: ExpenseStatus.PENDING, dueDate: shiftDateKey(today, 6), paidAtIso: null, notes: null },
    { id: 'pe-lun-4', tenantId: 't-luna', concept: 'Arriendo mensual atelier', category: ExpenseCategory.RENT, amountCents: 2100000_00, status: ExpenseStatus.PAID, dueDate: shiftDateKey(today, -4), paidAtIso: nowIso, notes: 'Calle 85' },
  ];

  return { supplies, assets, expenses };
}
