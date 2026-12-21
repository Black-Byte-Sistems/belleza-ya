import { resolvePublicAssetUrl } from '../services/asset-url.js';
import { getBusinessMonogram } from '../services/format.js';

interface AtelierCornerSprigProps {
  readonly corner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  readonly className?: string;
}

const CORNER_TRANSFORM: Record<NonNullable<AtelierCornerSprigProps['corner']>, string> = {
  'top-left': '',
  'top-right': '-scale-x-100',
  'bottom-left': '-scale-y-100',
  'bottom-right': '-scale-x-100 -scale-y-100',
};

export function AtelierCornerSprig({ corner = 'top-left', className = '' }: AtelierCornerSprigProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none h-9 w-9 text-oro-deco/75 ${CORNER_TRANSFORM[corner]} ${className}`}
    >
      <path
        d="M5 42C5 21 15 10 42 6"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M12 29C15 23 19 18 27 14"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M17 19C14 14 16 9 21 10C22 14 20 18 17 19Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M28 11C28 8 31 6 35 8C34 11 31 12 28 11Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="36" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function AtelierDiamondDivider({ className = '' }: { readonly className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-oro-deco/55 to-oro-deco/75" />
      <svg viewBox="0 0 24 12" fill="none" className="h-3 w-6 shrink-0 text-oro-deco">
        <path
          d="M12 1L15 6L12 11L9 6L12 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="3" cy="6" r="1" fill="currentColor" />
        <circle cx="21" cy="6" r="1" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-oro-deco/55 to-oro-deco/75" />
    </div>
  );
}

export function AtelierArchMotif({
  initials,
  compact = false,
}: {
  readonly initials: string;
  readonly compact?: boolean;
}) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center p-3 text-oro-deco">
      <svg viewBox="0 0 120 140" fill="none" className="h-full w-full" aria-hidden="true">
        <path
          d="M22 128V58C22 36 39 18 60 18C81 18 98 36 98 58V128"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <ellipse cx="60" cy="62" rx="28" ry="34" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M60 14V22M60 102V112M28 62H20M100 62H92"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M93 26L95 30L99 32L95 34L93 38L91 34L87 32L91 30L93 26Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M28 96L29.5 99L32.5 100.5L29.5 102L28 105L26.5 102L23.5 100.5L26.5 99L28 96Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`absolute font-display font-semibold tracking-wide text-crema/90 ${
          compact ? 'text-2xl' : 'text-4xl'
        }`}
      >
        {initials}
      </span>
    </div>
  );
}

interface AtelierPortraitArchProps {
  readonly avatarUrl?: string | null | undefined;
  readonly fullName: string;
  readonly compact?: boolean;
  readonly className?: string;
}

export function AtelierPortraitArch({ avatarUrl, fullName, compact = false, className = '' }: AtelierPortraitArchProps) {
  return (
    <div className={`atelier-arch ${className}`}>
      {avatarUrl ? (
        <img src={resolvePublicAssetUrl(avatarUrl)} alt={fullName} className="h-full w-full object-cover object-top" />
      ) : (
        <AtelierArchMotif initials={getBusinessMonogram(fullName)} compact={compact} />
      )}
    </div>
  );
}
