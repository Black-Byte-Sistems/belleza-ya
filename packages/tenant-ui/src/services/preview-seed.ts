import type {
  AppointmentDto,
  BarberRosterDto,
  CatalogItemDto,
  LoyaltyState,
  StaffBlockDto,
  TenantPublicSummary,
} from '@belleza-ya/shared';
import { getTodayDateKey } from './format.js';
import { buildBarberPreviewSeed, type PreviewStaffRecord } from './preview-seed-barber.js';
import { buildNailsPreviewSeed } from './preview-seed-nails.js';

export type { PreviewStaffRecord } from './preview-seed-barber.js';

export interface PreviewState {
  readonly tenants: readonly TenantPublicSummary[];
  readonly catalog: readonly CatalogItemDto[];
  readonly staff: readonly PreviewStaffRecord[];
  readonly rosterOverrides: Readonly<Record<string, Pick<BarberRosterDto, 'isWorkingToday' | 'shiftStart' | 'shiftEnd' | 'canAcceptAppointments'>>>;
  readonly appointments: readonly AppointmentDto[];
  readonly extraCommissions: Readonly<Record<string, { readonly productsCommissionCents: number }>>;
  readonly blocks: readonly StaffBlockDto[];
  readonly loyalty: Readonly<Record<string, LoyaltyState>>;
}

export function buildInitialPreviewState(): PreviewState {
  const today = getTodayDateKey();
  const barber = buildBarberPreviewSeed(today);
  const nails = buildNailsPreviewSeed(today);

  return {
    tenants: [...barber.tenants, ...nails.tenants],
    catalog: [...barber.catalog, ...nails.catalog],
    staff: [...barber.staff, ...nails.staff],
    rosterOverrides: {},
    appointments: [...barber.appointments, ...nails.appointments],
    extraCommissions: {
      'a-1': { productsCommissionCents: 1800_00 },
      'a-n1': { productsCommissionCents: 3300_00 },
    },
    blocks: [...barber.blocks, ...nails.blocks],
    loyalty: {
      't-esquina:3001234567': { stampsCount: 4, stampsThreshold: 5, hasFreeReward: false },
      't-esquina:3009876543': { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
      't-esquina:3115550192': { stampsCount: 2, stampsThreshold: 5, hasFreeReward: false },
      't-real:3009876543': { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
      't-luna:3107778899': { stampsCount: 4, stampsThreshold: 5, hasFreeReward: false },
      't-luna:3152223344': { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
      't-musa:3152223344': { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
    },
  };
}
