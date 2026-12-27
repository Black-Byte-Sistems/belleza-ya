import { useState } from 'react';
import { UserRole, type BarberRosterDto, type DelegableRole } from '@belleza-ya/shared';
import { getRoleLabel } from '../../services/role-labels.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY } from './panel-ui.js';

interface ManagerRoleControlProps {
  readonly preset: VerticalCopyPreset;
  readonly member: BarberRosterDto;
  readonly onChangeRole: (staffId: string, role: DelegableRole) => Promise<void>;
}

export function ManagerRoleControl({ preset, member, onChangeRole }: ManagerRoleControlProps) {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const firstName = member.fullName.trim().split(/\s+/)[0];
  const managerLabel = getRoleLabel(UserRole.MANAGER, preset).toLowerCase();
  const isManager = member.role === UserRole.MANAGER;

  const change = async (role: DelegableRole): Promise<void> => {
    setSaving(true);
    try {
      await onChangeRole(member.id, role);
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  };

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={BTN_SECONDARY}>
        {isManager ? `Quitar como ${managerLabel}` : `Hacer ${managerLabel}`}
      </button>
    );
  }

  return (
    <div role="group" aria-label={`Cambiar permisos de ${member.fullName}`} className="space-y-3 rounded-xl border border-acento p-3.5">
      {isManager ? (
        <p className="text-sm text-crema">{firstName} volverá a ver solo sus propias citas y comisiones.</p>
      ) : (
        <div className="space-y-1.5 text-sm">
          <p className="text-crema">
            {firstName} podrá ver las citas de todos, cobrar, cancelar, bloquear horas y manejar turnos e insumos.
          </p>
          <p className="text-suave">
            No verá la caja del negocio, lo que ganan los demás ni los gastos. Sí verá los precios, porque los necesita para cobrar.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void change(isManager ? UserRole.STAFF : UserRole.MANAGER)}
          className={BTN_PRIMARY}
        >
          {saving ? 'Guardando...' : isManager ? 'Sí, quitar' : 'Sí, darle permiso'}
        </button>
        <button type="button" disabled={saving} onClick={() => setConfirming(false)} className={BTN_QUIET}>Volver</button>
      </div>
    </div>
  );
}
