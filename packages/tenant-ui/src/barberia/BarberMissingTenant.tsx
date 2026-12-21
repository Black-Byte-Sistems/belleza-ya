import { useState, type FormEvent } from 'react';

interface BarberMissingTenantProps {
  readonly loadError: string;
  readonly routeSlug: string | null;
  readonly defaultRouteHash: string;
  readonly onNavigateHash: (hash: string) => void;
}

export function BarberMissingTenant({
  loadError,
  routeSlug,
  defaultRouteHash,
  onNavigateHash,
}: BarberMissingTenantProps) {
  const [slugInput, setSlugInput] = useState(routeSlug ?? '');

  const handleSubmit = (ev: FormEvent<HTMLFormElement>): void => {
    ev.preventDefault();
    const clean = slugInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!clean) return;
    onNavigateHash(`#/b/${clean}`);
  };

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl px-4 py-10 sm:px-6">
      <section className="space-y-4 rounded-2xl border border-linea bg-panel p-6">
        <span className="inline-flex rounded-full border border-neon-rojo/50 bg-neon-rojo/15 px-3 py-1 font-etiqueta text-[11px] tracking-wider text-crema uppercase">
          Enlace no válido
        </span>
        <h1 className="font-display text-4xl leading-none font-black text-crema uppercase">
          No encontramos esta barbería
        </h1>
        <p className="text-sm text-suave">{loadError}</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
          <label className="sr-only" htmlFor="barber-slug-lookup">Código de la barbería</label>
          <input
            id="barber-slug-lookup"
            type="text"
            placeholder="Código de la barbería"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value)}
            className="min-h-[44px] flex-1 rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/55"
          />
          <button
            type="submit"
            className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-5 font-display text-xl font-black tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover"
          >
            Abrir enlace
          </button>
        </form>
        {routeSlug && (
          <button
            type="button"
            onClick={() => onNavigateHash(defaultRouteHash)}
            className="inline-flex min-h-[44px] cursor-pointer items-center font-etiqueta text-xs text-acento-texto uppercase hover:underline"
          >
            ← Volver al enlace principal
          </button>
        )}
      </section>
    </main>
  );
}
