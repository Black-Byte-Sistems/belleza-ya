import { useEffect, useState, type FormEvent } from 'react';
import type { AuthSessionDto, TenantPublicSummary } from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import type { VerticalCopyPreset } from '../../types/index.js';

interface BarberLoginCardProps {
  readonly preset: VerticalCopyPreset;
  readonly tenants: readonly TenantPublicSummary[];
  readonly onAuthenticated: (session: AuthSessionDto) => void;
}

export function BarberLoginCard({ preset, tenants, onAuthenticated }: BarberLoginCardProps) {
  const [tenantSlug, setTenantSlug] = useState(tenants[0]?.slug ?? preset.defaultTenantSlug);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tenants.length > 0 && !tenants.some((t) => t.slug === tenantSlug)) {
      setTenantSlug(tenants[0]!.slug);
    }
  }, [tenants, tenantSlug]);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session = await apiClient.login({ tenantSlug, email, password });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-linea bg-panel p-5 sm:p-7">
      <div>
        <span className="font-etiqueta text-xs tracking-widest text-neon-rojo uppercase">
          Acceso equipo · Multi-tenant
        </span>
        <h2 className="mt-1 font-display text-3xl text-crema uppercase">
          Entra a tu {preset.businessSingular}
        </h2>
        <p className="mt-1 text-sm text-suave">
          El dueño administra marca, servicios, turnos del día y caja; cada {preset.specialistSingular.toLowerCase()} ve su {preset.stationLabel} y sus comisiones.
        </p>
      </div>

      <div className="space-y-2 rounded-xl border border-acento/40 bg-acento/10 p-3.5">
        <p className="font-etiqueta text-[11px] tracking-wider text-acento-texto uppercase">
          Accesos rápidos de muestra (rellenan el formulario)
        </p>
        <div className="flex flex-wrap gap-2">
          {preset.staffDemoCredentials.map((hint) => (
            <button
              key={hint.email}
              type="button"
              onClick={() => {
                setTenantSlug(hint.tenantSlug);
                setEmail(hint.email);
                setPassword(hint.password);
                setError(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-xl border border-acento/60 bg-panel-2 px-3 py-1.5 text-left font-etiqueta text-xs text-crema transition-colors hover:bg-acento hover:text-tinta"
            >
              {hint.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1.5" htmlFor="login-tenant-slug">
          <span className="font-etiqueta text-xs text-suave uppercase">{preset.businessSingular}</span>
          <select
            id="login-tenant-slug"
            name="tenantSlug"
            value={tenantSlug}
            onChange={(e) => setTenantSlug(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.slug}>{t.businessName}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5" htmlFor="login-email">
          <span className="font-etiqueta text-xs text-suave uppercase">Correo</span>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder={preset.defaultEmailHint}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/60"
          />
        </label>

        <label className="block space-y-1.5" htmlFor="login-password">
          <span className="font-etiqueta text-xs text-suave uppercase">Contraseña</span>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/60"
          />
        </label>

        {error && (
          <p className="rounded-xl border border-neon-rojo bg-neon-rojo/15 p-3 text-sm text-crema" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-6 font-display text-2xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover disabled:opacity-60"
        >
          {loading ? 'Verificando...' : 'Entrar al panel'}
        </button>
      </form>
    </div>
  );
}
