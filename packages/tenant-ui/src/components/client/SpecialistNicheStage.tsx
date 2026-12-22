import type { PointerEvent as ReactPointerEvent } from 'react';
import type { BarberRosterDto, TenantPublicSummary } from '@belleza-ya/shared';
import { useNicheCamera } from '../../hooks/useNicheCamera.js';
import { resolvePublicAssetUrl } from '../../services/asset-url.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { SpecialistDetailPanel } from './SpecialistDetailPanel.js';

interface SpecialistNicheStageProps {
  readonly variant: 'barber' | 'estetica';
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly staff: readonly BarberRosterDto[];
  readonly onSelectSpecialist: (id: string) => void;
  readonly onContinue: (specialist: BarberRosterDto) => void;
}

const MOTES = [1, 2, 3, 4, 5, 6, 7] as const;

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function SpecialistNicheStage({
  variant,
  preset,
  tenant,
  staff,
  onSelectSpecialist,
  onContinue,
}: SpecialistNicheStageProps) {
  const cam = useNicheCamera(staff.length);
  const zoomed = cam.activeIdx !== null;
  const activeSpecialist = cam.activeIdx !== null ? (staff[cam.activeIdx] ?? null) : null;
  const backdropUrl = resolvePublicAssetUrl(
    variant === 'estetica' ? '/media/studio-wall-estetica.jpg' : '/media/studio-wall-barber.jpg',
  );

  const handleOpen = (idx: number): void => {
    const member = staff[idx];
    if (!member) return;
    onSelectSpecialist(member.id);
    cam.openNiche(idx);
  };

  const handleStep = (delta: number): void => {
    if (staff.length === 0) return;
    const base = cam.activeIdx ?? 0;
    const nextIdx = (base + delta + staff.length) % staff.length;
    const member = staff[nextIdx];
    if (member) onSelectSpecialist(member.id);
    cam.stepNiche(delta);
  };

  const handlePointerMove = (ev: ReactPointerEvent<HTMLDivElement>): void => {
    const el = cam.stageRef.current;
    if (!el || zoomed) return;
    const rect = el.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    const y = ((ev.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    el.style.setProperty('--mx', `${x.toFixed(1)}%`);
    el.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  const stageClass = [
    'niche-stage',
    variant === 'estetica' ? 'is-estetica' : 'is-barber',
    zoomed ? 'is-zoomed' : '',
    cam.switching ? 'is-switching' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={cam.stageRef}
      className={stageClass}
      onPointerMove={handlePointerMove}
      aria-label={`Galería interactiva de ${preset.specialistPlural.toLowerCase()} de ${tenant.businessName}`}
    >
      <div
        className="niche-camera"
        style={{
          transform: `translate3d(${cam.camera.tx}px, ${cam.camera.ty}px, 0) scale(${cam.camera.scale})`,
        }}
      >
        <div className="niche-wall" aria-hidden="true">
          <img className="niche-wall-img" src={backdropUrl} alt="" />
          <div className="niche-wall-tint" />
          <div className="niche-beams" />
          <div className="niche-pointer-glow" />
        </div>

        <div className="niche-motes" aria-hidden="true">
          {MOTES.map((idx) => (
            <i key={idx} className={`niche-mote m${idx}`} />
          ))}
        </div>

        <div className="niche-floor" aria-hidden="true" />

        <div className="niche-row" role="list">
          {staff.map((member, idx) => {
            const isChosen = cam.activeIdx === idx;
            const isHovered = !zoomed && cam.hoveredIdx === idx;
            const shortName = member.fullName.trim().split(/\s+/)[0] ?? member.fullName;
            const num = String(idx + 1).padStart(2, '0');
            return (
              <button
                key={member.id}
                ref={(el) => {
                  cam.nicheRefs.current[idx] = el;
                }}
                type="button"
                role="listitem"
                aria-label={`${member.fullName}, horario ${member.shiftStart} a ${member.shiftEnd}`}
                aria-pressed={isChosen}
                className={`niche-item${isHovered ? ' is-hovered' : ''}${isChosen ? ' is-chosen' : ''}`}
                onMouseEnter={() => {
                  if (!zoomed) cam.setHoveredIdx(idx);
                }}
                onMouseLeave={() => cam.setHoveredIdx(null)}
                onFocus={() => {
                  if (!zoomed) cam.setHoveredIdx(idx);
                }}
                onBlur={() => cam.setHoveredIdx(null)}
                onClick={() => handleOpen(idx)}
              >
                <div className="niche-alcove">
                  {member.avatarUrl ? (
                    <img
                      className="niche-photo"
                      src={resolvePublicAssetUrl(member.avatarUrl)}
                      alt={`Retrato de ${member.fullName}`}
                    />
                  ) : (
                    <div className="niche-fallback" aria-hidden="true">
                      {getInitials(member.fullName)}
                    </div>
                  )}
                  <div className="niche-spot" aria-hidden="true" />
                </div>

                {member.avatarUrl ? (
                  <div className="niche-refl" aria-hidden="true">
                    <img src={resolvePublicAssetUrl(member.avatarUrl)} alt="" />
                  </div>
                ) : null}

                <div className="niche-plaque">
                  <strong>{shortName}</strong>
                  <span>
                    N°{num} · {member.shiftStart}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="niche-shelf-copy">
        <p className="niche-shelf-eyebrow">
          {tenant.businessName} · {staff.length} {staff.length === 1 ? 'disponible' : 'disponibles'}
        </p>
        <h1 className="niche-shelf-title">
          {variant === 'estetica' ? 'Elige a tu especialista' : 'Elige tu silla'}
        </h1>
        <p className="niche-shelf-hint">
          Toca cualquier retrato iluminado para acercar la cámara y ver su horario.
        </p>
      </div>

      <div className="niche-shade" aria-hidden="true" />

      <SpecialistDetailPanel
        open={zoomed}
        specialist={activeSpecialist}
        activeIndex={cam.activeIdx ?? 0}
        total={staff.length}
        preset={preset}
        businessName={tenant.businessName}
        onContinue={onContinue}
        onBack={cam.closeNiche}
        onPrev={() => handleStep(-1)}
        onNext={() => handleStep(1)}
      />
    </div>
  );
}
