import { BusinessVertical, UserRole } from '@belleza-ya/shared';
import type { DataSourceMode, DemoCredentialHint, VerticalCopyPreset } from '../../types/index.js';

interface DemoRoleQuickAccessProps {
  readonly mode: DataSourceMode;
  readonly preset: VerticalCopyPreset;
  readonly scopedSlug?: string | null | undefined;
  readonly loading: boolean;
  readonly onQuickLogin: (credential: DemoCredentialHint) => void;
}

export function resolveScopedDemoCredentials(
  preset: VerticalCopyPreset,
  scopedSlug?: string | null,
): readonly DemoCredentialHint[] {
  const targetSlug = scopedSlug ?? preset.defaultTenantSlug;
  const matched = preset.staffDemoCredentials.filter((c) => c.tenantSlug === targetSlug);
  if (matched.length > 0) return matched;
  return preset.staffDemoCredentials.filter((c) => c.tenantSlug === preset.defaultTenantSlug);
}

export function DemoRoleQuickAccess({
  mode,
  preset,
  scopedSlug,
  loading,
  onQuickLogin,
}: DemoRoleQuickAccessProps) {
  if (mode !== 'preview') return null;
  const credentials = resolveScopedDemoCredentials(preset, scopedSlug);
  if (credentials.length === 0) return null;
  const isNails = preset.vertical === BusinessVertical.NAILS_BEAUTY;

  return (
    <div className="space-y-3 border-t border-linea pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-etiqueta text-[11px] tracking-wider text-acento-texto uppercase">
          Acceso rápido de prueba · 1 clic
        </span>
        <span className="font-etiqueta text-[10px] text-suave uppercase">Solo modo demo</span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {credentials.map((cred) => {
          const isOwner = cred.role === UserRole.OWNER;
          const badge = isOwner
            ? isNails
              ? 'Jefa · Admin'
              : 'Jefe · Admin'
            : isNails
              ? 'Estilista'
              : 'Barbero';

          return (
            <button
              key={cred.email}
              type="button"
              disabled={loading}
              onClick={() => onQuickLogin(cred)}
              className="group flex min-h-[44px] cursor-pointer flex-col justify-between gap-1.5 rounded-2xl border border-linea-fuerte bg-panel-2 p-3.5 text-left transition-colors hover:border-acento disabled:opacity-60"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-etiqueta text-[10px] uppercase ${
                    isOwner
                      ? 'bg-acento/18 font-bold text-acento-texto'
                      : 'border border-linea-fuerte bg-panel text-suave'
                  }`}
                >
                  {badge}
                </span>
                <span className="font-etiqueta text-[10px] text-acento-texto uppercase transition-transform group-hover:translate-x-0.5">
                  Entrar →
                </span>
              </div>
              <strong className="text-sm font-semibold text-crema">{cred.label}</strong>
              <p className="text-xs leading-snug text-suave">{cred.roleSummary}</p>
              <span className="font-etiqueta text-[11px] text-suave/80">{cred.email}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface DemoRoleSwitchButtonProps {
  readonly mode: DataSourceMode;
  readonly preset: VerticalCopyPreset;
  readonly tenantSlug: string;
  readonly currentRole: UserRole;
  readonly switching: boolean;
  readonly onSwitch: (credential: DemoCredentialHint) => void;
}

export function DemoRoleSwitchButton({
  mode,
  preset,
  tenantSlug,
  currentRole,
  switching,
  onSwitch,
}: DemoRoleSwitchButtonProps) {
  if (mode !== 'preview') return null;
  const scoped = resolveScopedDemoCredentials(preset, tenantSlug);
  const target = scoped.find((c) => c.role !== currentRole);
  if (!target) return null;

  const isNails = preset.vertical === BusinessVertical.NAILS_BEAUTY;
  const label =
    target.role === UserRole.OWNER
      ? isNails
        ? 'Ver como jefa'
        : 'Ver como jefe'
      : isNails
        ? 'Ver como estilista'
        : 'Ver como barbero';

  return (
    <button
      type="button"
      disabled={switching}
      onClick={() => onSwitch(target)}
      className="min-h-[44px] cursor-pointer rounded-xl border border-acento/60 bg-acento/12 px-3.5 font-etiqueta text-xs text-acento-texto uppercase transition-colors hover:bg-acento hover:text-tinta disabled:opacity-60"
    >
      {switching ? 'Cambiando...' : label}
    </button>
  );
}
