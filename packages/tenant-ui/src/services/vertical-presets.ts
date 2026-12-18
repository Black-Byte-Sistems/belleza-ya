import { BusinessVertical, TenantBrandThemeId, type TenantBrandingConfig } from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../types/index.js';

export const BARBER_VERTICAL_PRESET: VerticalCopyPreset = {
  vertical: BusinessVertical.BARBER,
  brandTitle: 'Belleza-Ya · Barbería',
  brandSubtitle: 'Agenda sin cruces, cobro rápido y comisiones para barberías.',
  footerNote: 'Portal operativo para barberías afiliadas a Belleza-Ya.',
  businessSingular: 'barbería',
  businessPlural: 'barberías',
  specialistSingular: 'Barbero',
  specialistPlural: 'Barberos',
  stationLabel: 'silla',
  rosterTabLabel: 'Quién motila',
  ownerWorkSwitchLabel: '¿También motilas hoy?',
  bookingEyebrow: 'Reserva sin crear cuenta',
  bookingDefaultTitle: 'Reserva tu silla',
  panelEyebrow: 'Operación diaria · Silla y caja',
  panelDefaultTitle: 'Panel del barbero y dueño',
  rosterHeadline: 'Quién motila hoy y horarios',
  blockHeadline: 'Apartar espacio en silla',
  defaultTenantSlug: 'barberia-la-esquina',
  defaultEmailHint: 'andres@laesquina.co',
  clientDemoPhones: [
    { phone: '3001234567', label: '3001234567 (4/5)' },
    { phone: '3009876543', label: '3009876543 (5/5 Gratis)' },
  ],
  staffDemoCredentials: [
    { label: 'Andrés · Dueño que motila', tenantSlug: 'barberia-la-esquina', email: 'andres@laesquina.co', password: 'demo1234' },
    { label: 'Camilo · Ayudante', tenantSlug: 'barberia-la-esquina', email: 'camilo@laesquina.co', password: 'demo1234' },
    { label: 'Mateo · Dueño Studio Corte Real', tenantSlug: 'studio-corte-real', email: 'mateo@cortereal.co', password: 'demo1234' },
  ],
  loyaltyUnitPlural: 'cortes',
  availableThemes: [
    { id: TenantBrandThemeId.NEON_BARBER, label: 'Neón Nocturno', description: 'Fondo oscuro carbón con acento dorado y neón rojo/azul.', previewSwatchHex: '#FFD21F' },
    { id: TenantBrandThemeId.OBSIDIAN_GOLD, label: 'Obsidiana & Oro', description: 'Negro mate elegante con acento dorado cobre.', previewSwatchHex: '#D4A24C' },
  ],
  adminRouteLabel: 'Panel barbero',
  adminRouteHash: '#/barbero',
  clientRouteHash: '#/reservar',
};

export const NAILS_VERTICAL_PRESET: VerticalCopyPreset = {
  vertical: BusinessVertical.NAILS_BEAUTY,
  brandTitle: 'Belleza-Ya · Estudio',
  brandSubtitle: 'Agenda de uñas, cejas, pestañas y maquillaje con caja clara.',
  footerNote: 'Portal operativo para estudios de uñas y belleza afiliados a Belleza-Ya.',
  businessSingular: 'estudio',
  businessPlural: 'estudios de uñas y belleza',
  specialistSingular: 'Especialista',
  specialistPlural: 'Especialistas',
  stationLabel: 'estación',
  rosterTabLabel: 'En turno hoy',
  ownerWorkSwitchLabel: '¿También atiendes citas hoy?',
  bookingEyebrow: 'Agenda tu cita sin clave',
  bookingDefaultTitle: 'Reserva tu turno',
  panelEyebrow: 'Operación diaria · Estación y caja',
  panelDefaultTitle: 'Panel del estudio y especialistas',
  rosterHeadline: 'Especialistas en turno hoy',
  blockHeadline: 'Apartar espacio en estación',
  defaultTenantSlug: 'atelier-luna-nails',
  defaultEmailHint: 'valentina@lunanails.co',
  clientDemoPhones: [
    { phone: '3107778899', label: '3107778899 (4/5)' },
    { phone: '3152223344', label: '3152223344 (5/5 Gratis)' },
  ],
  staffDemoCredentials: [
    { label: 'Valentina · Dueña especialista', tenantSlug: 'atelier-luna-nails', email: 'valentina@lunanails.co', password: 'demo1234' },
    { label: 'Camila R. · Especialista', tenantSlug: 'atelier-luna-nails', email: 'camila@lunanails.co', password: 'demo1234' },
    { label: 'Carolina · Dueña Musa Studio', tenantSlug: 'musa-lash-studio', email: 'carolina@musastudio.co', password: 'demo1234' },
  ],
  loyaltyUnitPlural: 'visitas',
  availableThemes: [
    { id: TenantBrandThemeId.ATELIER_ROSE, label: 'Atelier Borgoña', description: 'Porcelana cálida con vino borgoña y seda rosa.', previewSwatchHex: '#9E334B' },
    { id: TenantBrandThemeId.SAGE_STUDIO, label: 'Botánico Salvia', description: 'Lino marfil con verde salvia profundo.', previewSwatchHex: '#2D5A4C' },
  ],
  adminRouteLabel: 'Panel estudio',
  adminRouteHash: '#/panel',
  clientRouteHash: '#/reservar',
};

export function resolveVerticalPreset(vertical: BusinessVertical): VerticalCopyPreset {
  return vertical === BusinessVertical.NAILS_BEAUTY ? NAILS_VERTICAL_PRESET : BARBER_VERTICAL_PRESET;
}

function resolveHexContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1B1005' : '#FFFFFF';
}

export function applyTenantBrandingToDocument(branding: TenantBrandingConfig | null | undefined): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!branding) {
    root.removeAttribute('data-brand-theme');
    root.style.removeProperty('--color-acento');
    root.style.removeProperty('--color-acento-hover');
    root.style.removeProperty('--color-tinta');
    return;
  }
  root.setAttribute('data-brand-theme', branding.themeId);
  if (branding.accentHex && /^#[0-9a-fA-F]{6}$/.test(branding.accentHex)) {
    root.style.setProperty('--color-acento', branding.accentHex);
    root.style.setProperty('--color-acento-hover', branding.accentHex);
    root.style.setProperty('--color-tinta', resolveHexContrastInk(branding.accentHex));
  } else {
    root.style.removeProperty('--color-acento');
    root.style.removeProperty('--color-acento-hover');
    root.style.removeProperty('--color-tinta');
  }
}
