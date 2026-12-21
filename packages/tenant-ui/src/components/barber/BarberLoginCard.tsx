import { useState, type FormEvent } from 'react';
import { DEFAULT_BRAND_NAME, type AuthSessionDto } from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import type { DataSourceMode, DemoCredentialHint, VerticalCopyPreset } from '../../types/index.js';
import { DemoRoleQuickAccess } from './DemoRoleQuickAccess.js';

interface BarberLoginCardProps {
  readonly preset: VerticalCopyPreset;
  readonly mode: DataSourceMode;
  readonly scopedSlug?: string | null | undefined;
  readonly onAuthenticated: (session: AuthSessionDto) => void;
}

export function BarberLoginCard({ preset, mode, scopedSlug, onAuthenticated }: BarberLoginCardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const authenticateWith = async (
    nextEmail: string,
    nextPassword: string,
    tenantSlug?: string | null,
  ): Promise<void> => {
    setError(null);
    setLoading(true);
    try {
      const session = await apiClient.login({
        ...(tenantSlug ? { tenantSlug } : {}),
        email: nextEmail,
        password: nextPassword,
      });
      if (session.user.vertical !== preset.vertical) {
        setError(`Esta cuenta pertenece al otro portal de ${DEFAULT_BRAND_NAME}.`);
        return;
      }
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Correo o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    await authenticateWith(email, password, scopedSlug);
  };

  const handleQuickLogin = (credential: DemoCredentialHint): void => {
    setEmail(credential.email);
    setPassword(credential.password);
    void authenticateWith(credential.email, credential.password, credential.tenantSlug);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 rounded-3xl border border-linea bg-panel p-6 sm:p-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-linea-fuerte bg-panel-2 px-3 py-1">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-3.5 w-3.5 text-acento-texto" aria-hidden="true">
            <rect x="4" y="9" width="12" height="8" rx="2" />
            <path d="M7 9V6a3 3 0 0 1 6 0v3" />
          </svg>
          <span className="font-etiqueta text-[11px] tracking-wider text-suave uppercase">
            Acceso privado
          </span>
        </div>
        <h2 className="font-display text-3xl leading-none text-crema sm:text-4xl">
          Entra a tu {preset.businessSingular}
        </h2>
        <p className="text-sm leading-relaxed text-suave">
          Ingresa con tu correo y contraseña asignados. Identificamos tu local automáticamente en el servidor sin mostrar otros negocios.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1.5" htmlFor="login-email">
          <span className="font-etiqueta text-xs text-suave uppercase">Correo</span>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="tu-correo@tunegocio.co"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-4 text-base text-crema placeholder:text-suave/55"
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
            className="min-h-[48px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-4 text-base text-crema placeholder:text-suave/55"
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
          className="flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-6 font-display text-2xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover disabled:opacity-60"
        >
          {loading ? 'Verificando...' : 'Entrar al panel'}
        </button>
      </form>

      <DemoRoleQuickAccess
        mode={mode}
        preset={preset}
        scopedSlug={scopedSlug}
        loading={loading}
        onQuickLogin={handleQuickLogin}
      />
    </div>
  );
}
