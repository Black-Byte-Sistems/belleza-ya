import { canSeeIncome, UserRole, type BarberRosterDto, type DelegableRole } from '@belleza-ya/shared';
import { getRoleLabel } from '../../services/role-labels.js';
import type { RosterUpdateInput, VerticalCopyPreset } from '../../types/index.js';
import { ManagerRoleControl } from './ManagerRoleControl.js';
import { PANEL_FIELD } from './panel-ui.js';
import { PanelHeading } from './PanelHeading.js';

interface DailyRosterPanelProps {
  readonly preset: VerticalCopyPreset;
  readonly tenantId: string;
  readonly viewerRole: UserRole;
  readonly roster: readonly BarberRosterDto[];
  readonly onUpdateRoster: (input: RosterUpdateInput) => Promise<void>;
  readonly onChangeRole: (staffId: string, role: DelegableRole) => Promise<void>;
}

const SHIFT_FIELDS = [
  { field: 'shiftStart', label: 'Entra' },
  { field: 'shiftEnd', label: 'Sale' },
] as const;

export function DailyRosterPanel({ preset, tenantId, viewerRole, roster, onUpdateRoster, onChangeRole }: DailyRosterPanelProps) {
  const handleToggle = (member: BarberRosterDto, nextWorking: boolean): void => {
    void onUpdateRoster({
      tenantId,
      staffId: member.id,
      workDate: member.workDate,
      isWorkingToday: nextWorking,
      canAcceptAppointments: nextWorking || (member.role !== UserRole.OWNER && member.canAcceptAppointments),
      shiftStart: member.shiftStart,
      shiftEnd: member.shiftEnd,
    });
  };

  const handleShiftChange = (member: BarberRosterDto, field: 'shiftStart' | 'shiftEnd', value: string): void => {
    const shiftStart = field === 'shiftStart' ? value : member.shiftStart;
    const shiftEnd = field === 'shiftEnd' ? value : member.shiftEnd;
    if (!shiftStart || !shiftEnd || shiftEnd <= shiftStart) return;

    void onUpdateRoster({
      tenantId,
      staffId: member.id,
      workDate: member.workDate,
      isWorkingToday: member.isWorkingToday,
      canAcceptAppointments: member.canAcceptAppointments,
      shiftStart,
      shiftEnd,
    });
  };

  return (
    <section className="space-y-4" aria-label="Quién trabaja hoy">
      <PanelHeading title="Quién trabaja hoy" hint="Si apagas a alguien, tus clientes no podrán reservarle hoy." />

      <ul className="grid gap-2.5 md:grid-cols-2">
        {roster.map((member) => {
          const active = member.isWorkingToday && member.canAcceptAppointments;

          return (
            <li key={member.id} className="space-y-3 rounded-2xl border border-linea bg-panel p-4">
              <button
                type="button"
                role="switch"
                aria-checked={active}
                aria-label={`${member.fullName} trabaja hoy`}
                onClick={() => handleToggle(member, !active)}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 text-left"
              >
                <span className="min-w-0">
                  <span className="block text-lg leading-snug font-semibold break-words text-crema">{member.fullName}</span>
                  <span className="block text-sm text-suave">
                    {getRoleLabel(member.role, preset)} · {active ? 'Trabaja hoy' : 'Hoy no trabaja'}
                  </span>
                </span>
                <span aria-hidden="true" className={`flex h-8 w-14 shrink-0 items-center rounded-full border p-1 transition-colors ${active ? 'justify-end border-acento bg-acento' : 'border-linea-fuerte bg-panel-2'}`}>
                  <span className={`h-5.5 w-5.5 rounded-full ${active ? 'bg-tinta' : 'bg-suave'}`} />
                </span>
              </button>

              {active && (
                <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
                  {SHIFT_FIELDS.map(({ field, label }) => (
                    <label key={field} className="block space-y-1.5">
                      <span className="block text-sm font-medium text-suave">{label}</span>
                      <input
                        type="time"
                        aria-label={`${label} ${member.fullName}`}
                        value={member[field]}
                        onChange={(e) => handleShiftChange(member, field, e.target.value)}
                        className={PANEL_FIELD}
                      />
                    </label>
                  ))}
                </div>
              )}
              {member.serviceCommissionBps !== null && member.productCommissionBps !== null && (
                <p className="text-sm text-suave">
                  Gana {Math.round(member.serviceCommissionBps / 100)} % de los servicios y{' '}
                  {Math.round(member.productCommissionBps / 100)} % de los productos.
                </p>
              )}
              {canSeeIncome(viewerRole) && member.role !== UserRole.OWNER && (
                <ManagerRoleControl preset={preset} member={member} onChangeRole={onChangeRole} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
