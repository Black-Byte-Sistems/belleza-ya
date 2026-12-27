import type {
  AppointmentStatus,
  BillingInterval,
  BusinessVertical,
  CatalogItemType,
  MembershipPlanCode,
  PaymentMethod,
  PaymentStatus,
  ScheduleBlockReason,
  SubscriptionStatus,
  TenantBrandThemeId,
  UserRole,
} from './enums.js';
import type { PaymentPart } from './payments.js';

export interface LoyaltyState {
  readonly stampsCount: number;
  readonly stampsThreshold: number;
  readonly hasFreeReward: boolean;
}

export interface CommissionSnapshot {
  readonly grossAmountCents: number;
  readonly costPriceCents: number;
  readonly commissionBps: number;
  readonly staffCommissionCents: number;
  readonly tenantNetCents: number;
}

export interface MembershipPlanSummary {
  readonly code: MembershipPlanCode;
  readonly name: string;
  readonly interval: BillingInterval;
  readonly priceCop: number;
  readonly maxStaff: number;
  readonly includesWompiCheckout: boolean;
  readonly includesDeliveryModule: boolean;
}

export interface TenantSubscriptionSummary {
  readonly tenantId: string;
  readonly planCode: MembershipPlanCode;
  readonly status: SubscriptionStatus;
  readonly currentPeriodEndIso: string;
}

export interface TenantBrandingConfig {
  readonly themeId: TenantBrandThemeId;
  readonly accentHex: string | null;
  readonly logoUrl: string | null;
  readonly tagline: string | null;
  readonly customFields: Readonly<Record<string, string>>;
}

export interface TenantPublicSummary {
  readonly id: string;
  readonly slug: string;
  readonly vertical: BusinessVertical;
  readonly businessName: string;
  readonly loyaltyThreshold: number;
  readonly openDaysLabel: string;
  readonly hoursLabel: string;
  readonly acceptsWompi: boolean;
  readonly nequiQrPhone: string | null;
  readonly whatsappPhone: string | null;
  readonly depositPercent: number;
  readonly mapsUrl: string | null;
  readonly remindersEnabled: boolean;
  readonly reviewsEnabled: boolean;
  readonly reactivationDays: number;
  readonly branding: TenantBrandingConfig;
}

export interface UpdateTenantSettingsPayload {
  readonly businessName?: string | undefined;
  readonly openDaysLabel?: string | undefined;
  readonly defaultOpenTime?: string | undefined;
  readonly defaultCloseTime?: string | undefined;
  readonly nequiQrPhone?: string | null | undefined;
  readonly whatsappPhone?: string | null | undefined;
  readonly loyaltyThreshold?: number | undefined;
  readonly depositPercent?: number | undefined;
  readonly mapsUrl?: string | null | undefined;
  readonly remindersEnabled?: boolean | undefined;
  readonly reviewsEnabled?: boolean | undefined;
  readonly reactivationDays?: number | undefined;
  readonly branding?: Partial<TenantBrandingConfig> | undefined;
}

export interface CreateCatalogItemPayload {
  readonly itemType: CatalogItemType;
  readonly name: string;
  readonly durationMinutes: number | null;
  readonly costPriceCents: number;
  readonly salePriceCents: number;
  readonly stockQuantity: number;
  readonly imageUrl?: string | null | undefined;
}

export interface CatalogItemDto {
  readonly id: string;
  readonly tenantId: string;
  readonly itemType: CatalogItemType;
  readonly name: string;
  readonly durationMinutes: number | null;
  readonly salePriceCents: number;
  readonly stockQuantity: number;
  readonly lowStockAlert: boolean;
  readonly imageUrl?: string | null | undefined;
}

export interface BarberRosterDto {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly specialty?: string | null;
  readonly avatarUrl?: string | null;
  readonly canAcceptAppointments: boolean;
  /** Null when the viewer may not know what this person earns. */
  readonly serviceCommissionBps: number | null;
  readonly productCommissionBps: number | null;
  readonly workDate: string;
  readonly isWorkingToday: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
}

export interface TimeSlotDto {
  readonly startIso: string;
  readonly endIso: string;
  readonly label: string;
  readonly available: boolean;
}

export interface StaffBlockDto {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export interface ProductLine {
  readonly productId: string;
  readonly quantity: number;
}

export interface ReservedProductDto extends ProductLine {
  readonly name: string;
  readonly unitSaleCents: number;
}

export interface AppointmentDto {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly staffName: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail?: string | null;
  readonly serviceId: string;
  readonly serviceName: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly status: AppointmentStatus;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly servicePriceCents: number;
  readonly depositCents: number;
  readonly balanceDueCents: number;
  readonly extrasTotalCents: number;
  readonly tipCents: number;
  readonly totalCents: number;
  readonly freeRewardApplied: boolean;
  readonly reviewToken?: string | null;
  /** Products the client set aside with the booking. */
  readonly reservedProducts?: readonly ReservedProductDto[];
  /** True when the viewer may not know how much was charged; the amounts arrive as zero. */
  readonly amountsHidden?: boolean;
  /** Part of the total already paid as a deposit before the visit. */
  readonly depositApplied?: PaymentPart | null;
  /** Only set when someone other than the assigned specialist confirmed the payment. */
  readonly chargedByName?: string | null;
}

export interface BarberCommissionLedgerDto {
  readonly staffId: string;
  readonly staffName: string;
  readonly completedCount: number;
  readonly servicesCommissionCents: number;
  readonly productsCommissionCents: number;
  readonly tipsCents: number;
  readonly collectedPersonalNequiCents: number;
  readonly netPayoutCents: number;
}

export interface DailyCashSummaryDto {
  readonly date: string;
  readonly cashCents: number;
  readonly wompiCents: number;
  readonly nequiBusinessCents: number;
  readonly nequiStaffCents: number;
  readonly tipsCents: number;
  readonly totalCents: number;
  readonly byBarber: readonly BarberCommissionLedgerDto[];
}
