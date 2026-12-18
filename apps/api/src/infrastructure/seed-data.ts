import { BusinessVertical, TenantBrandThemeId, UserRole, type TenantPublicSummary } from '@belleza-ya/shared';
import { SEED_CATALOG as BARBER_CATALOG } from './seed-catalog.js';
import { SEED_NAILS_CATALOG, SEED_NAILS_STAFF, SEED_NAILS_TENANTS } from './seed-nails.js';
export { LOW_STOCK_THRESHOLD, type SeedCatalogSpec } from './seed-catalog.js';

export interface SeedStaffSpec {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly canAcceptAppointments: boolean;
  readonly serviceCommissionBps: number;
  readonly productCommissionBps: number;
  readonly defaultIsWorking: boolean;
  readonly defaultShiftStart: string;
  readonly defaultShiftEnd: string;
}

export function resolveDemoSeedPassword(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.DEMO_SEED_PASSWORD?.trim();
  return configured && configured.length > 0 ? configured : 'demo1234';
}

const TENANT_ESQUINA_ID = '11111111-1111-4111-8111-111111111001';
const TENANT_CORTE_REAL_ID = '22222222-2222-4222-8222-222222222001';

const BARBER_TENANTS: readonly TenantPublicSummary[] = [
  {
    id: TENANT_ESQUINA_ID,
    slug: 'barberia-la-esquina',
    vertical: BusinessVertical.BARBER,
    businessName: 'Barbería La Esquina',
    loyaltyThreshold: 5,
    openDaysLabel: 'Lunes a sábado',
    hoursLabel: '09:00 - 19:00',
    acceptsWompi: true,
    nequiQrPhone: '3001112233',
    branding: {
      themeId: TenantBrandThemeId.NEON_BARBER,
      accentHex: null,
      logoUrl: null,
      tagline: 'Fade clásico, barba y estilo urbano',
      customFields: { especialidad: 'Barbería tradicional y fades' },
    },
  },
  {
    id: TENANT_CORTE_REAL_ID,
    slug: 'studio-corte-real',
    vertical: BusinessVertical.BARBER,
    businessName: 'Studio Corte Real',
    loyaltyThreshold: 5,
    openDaysLabel: 'Lunes a sábado',
    hoursLabel: '09:00 - 18:00',
    acceptsWompi: false,
    nequiQrPhone: '3119998877',
    branding: {
      themeId: TenantBrandThemeId.OBSIDIAN_GOLD,
      accentHex: null,
      logoUrl: null,
      tagline: 'Estudio masculino y perfilado ejecutivo',
      customFields: {},
    },
  },
];

export const SEED_TENANTS: readonly TenantPublicSummary[] = [...BARBER_TENANTS, ...SEED_NAILS_TENANTS];

export const SEED_CATALOG = [...BARBER_CATALOG, ...SEED_NAILS_CATALOG] as const;

const BARBER_STAFF: readonly SeedStaffSpec[] = [
  {
    id: '11111111-1111-4111-8111-111111112001',
    tenantId: TENANT_ESQUINA_ID,
    fullName: 'Andrés',
    email: 'andres@laesquina.co',
    role: UserRole.OWNER,
    canAcceptAppointments: true,
    serviceCommissionBps: 5000,
    productCommissionBps: 1000,
    defaultIsWorking: true,
    defaultShiftStart: '09:00',
    defaultShiftEnd: '19:00',
  },
  {
    id: '11111111-1111-4111-8111-111111112002',
    tenantId: TENANT_ESQUINA_ID,
    fullName: 'Camilo',
    email: 'camilo@laesquina.co',
    role: UserRole.STAFF,
    canAcceptAppointments: true,
    serviceCommissionBps: 4500,
    productCommissionBps: 1000,
    defaultIsWorking: true,
    defaultShiftStart: '09:00',
    defaultShiftEnd: '19:00',
  },
  {
    id: '11111111-1111-4111-8111-111111112003',
    tenantId: TENANT_ESQUINA_ID,
    fullName: 'Yeison',
    email: 'yeison@laesquina.co',
    role: UserRole.STAFF,
    canAcceptAppointments: true,
    serviceCommissionBps: 5000,
    productCommissionBps: 1500,
    defaultIsWorking: true,
    defaultShiftStart: '10:00',
    defaultShiftEnd: '19:00',
  },
  {
    id: '22222222-2222-4222-8222-222222223001',
    tenantId: TENANT_CORTE_REAL_ID,
    fullName: 'Mateo',
    email: 'mateo@cortereal.co',
    role: UserRole.OWNER,
    canAcceptAppointments: false,
    serviceCommissionBps: 5000,
    productCommissionBps: 1000,
    defaultIsWorking: true,
    defaultShiftStart: '09:00',
    defaultShiftEnd: '18:00',
  },
  {
    id: '22222222-2222-4222-8222-222222223002',
    tenantId: TENANT_CORTE_REAL_ID,
    fullName: 'Sofía',
    email: 'sofia@cortereal.co',
    role: UserRole.STAFF,
    canAcceptAppointments: true,
    serviceCommissionBps: 5000,
    productCommissionBps: 1200,
    defaultIsWorking: true,
    defaultShiftStart: '09:00',
    defaultShiftEnd: '18:00',
  },
];

export const SEED_STAFF: readonly SeedStaffSpec[] = [...BARBER_STAFF, ...SEED_NAILS_STAFF];
