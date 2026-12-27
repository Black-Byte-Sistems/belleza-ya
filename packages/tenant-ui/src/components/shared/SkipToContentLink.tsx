interface SkipToContentLinkProps {
  readonly className: string;
}

/** Moves focus without touching the URL hash, which the portals use to choose the screen. */
export function SkipToContentLink({ className }: SkipToContentLinkProps) {
  return (
    <a
      href="#main"
      onClick={(ev) => {
        ev.preventDefault();
        document.getElementById('main')?.focus();
      }}
      className={className}
    >
      Saltar al contenido
    </a>
  );
}
