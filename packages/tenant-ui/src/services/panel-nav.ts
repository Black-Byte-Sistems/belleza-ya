import { UserRole } from '@belleza-ya/shared';

export type PanelView =
  | 'agenda'
  | 'cash'
  | 'roster'
  | 'blocks'
  | 'photo'
  | 'business'
  | 'catalog'
  | 'supplies'
  | 'assets'
  | 'expenses'
  | 'settings'
  | 'reviews';

export type PanelSectionId = 'today' | 'cash' | 'team' | 'stock' | 'business' | 'profile';

export interface PanelSection {
  readonly id: PanelSectionId;
  readonly label: string;
  /** First view opens when the section is tapped. */
  readonly views: readonly { readonly id: PanelView; readonly label: string }[];
}

const OWNER_SECTIONS: readonly PanelSection[] = [
  { id: 'today', label: 'Hoy', views: [{ id: 'agenda', label: 'Citas' }] },
  { id: 'cash', label: 'Caja', views: [{ id: 'cash', label: 'Caja' }] },
  {
    id: 'team',
    label: 'Equipo',
    views: [
      { id: 'roster', label: 'Turnos' },
      { id: 'blocks', label: 'Horas bloqueadas' },
      { id: 'photo', label: 'Fotos' },
    ],
  },
  {
    id: 'business',
    label: 'Mi negocio',
    views: [
      { id: 'business', label: 'Mi negocio' },
      { id: 'catalog', label: 'Servicios y productos' },
      { id: 'supplies', label: 'Insumos' },
      { id: 'expenses', label: 'Gastos y recibos' },
      { id: 'assets', label: 'Equipos y muebles' },
      { id: 'reviews', label: 'Reseñas y avisos' },
      { id: 'settings', label: 'Datos, horario y colores' },
    ],
  },
];

const MANAGER_SECTIONS: readonly PanelSection[] = [
  { id: 'today', label: 'Hoy', views: [{ id: 'agenda', label: 'Citas' }] },
  { id: 'cash', label: 'Mis comisiones', views: [{ id: 'cash', label: 'Mis comisiones' }] },
  {
    id: 'team',
    label: 'Equipo',
    views: [
      { id: 'roster', label: 'Turnos' },
      { id: 'blocks', label: 'Horas bloqueadas' },
    ],
  },
  { id: 'stock', label: 'Insumos', views: [{ id: 'supplies', label: 'Insumos' }] },
  { id: 'profile', label: 'Mi perfil', views: [{ id: 'photo', label: 'Mi foto' }] },
];

const STAFF_SECTIONS: readonly PanelSection[] = [
  { id: 'today', label: 'Hoy', views: [{ id: 'agenda', label: 'Citas' }] },
  { id: 'cash', label: 'Mis comisiones', views: [{ id: 'cash', label: 'Mis comisiones' }] },
  {
    id: 'profile',
    label: 'Mi perfil',
    views: [
      { id: 'blocks', label: 'Horas bloqueadas' },
      { id: 'photo', label: 'Mi foto' },
    ],
  },
];

export function getPanelSections(role: UserRole): readonly PanelSection[] {
  if (role === UserRole.OWNER) return OWNER_SECTIONS;
  return role === UserRole.MANAGER ? MANAGER_SECTIONS : STAFF_SECTIONS;
}

/** Falls back to the agenda when the role cannot open the requested view. */
export function resolvePanelView(
  role: UserRole,
  requested: PanelView,
): { readonly section: PanelSection; readonly view: PanelView } {
  const sections = getPanelSections(role);
  const section = sections.find((s) => s.views.some((v) => v.id === requested));
  return section ? { section, view: requested } : { section: sections[0]!, view: 'agenda' };
}
