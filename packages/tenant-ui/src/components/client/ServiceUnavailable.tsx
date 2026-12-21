interface ServiceUnavailableProps {
  readonly message: string;
  readonly onRetry: () => void;
}

export function ServiceUnavailable({ message, onRetry }: ServiceUnavailableProps) {
  return (
    <section role="alert" className="mx-auto w-full max-w-xl space-y-4 rounded-2xl border border-linea bg-panel p-6 text-center">
      <h1 className="font-display text-3xl leading-tight font-bold text-crema">No pudimos abrir la agenda</h1>
      <p className="text-sm text-suave">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl bg-acento px-6 text-sm font-semibold text-tinta transition-colors hover:bg-acento-hover"
      >
        Reintentar
      </button>
    </section>
  );
}
