import type {
  AppointmentDto,
  AppointmentStatus,
  AuthSessionDto,
  AutomationSummaryDto,
  BarberRosterDto,
  BusinessVertical,
  CatalogItemDto,
  CreateCatalogItemPayload,
  DailyCashSummaryDto,
  InternalOperationsDto,
  LoyaltyState,
  PaymentMethod,
  ProductLine,
  ScheduleBlockReason,
  StaffBlockDto,
  TenantBrandThemeId,
  TenantPublicSummary,
  TenantReviewsSummaryDto,
  UpdateTenantSettingsPayload,
  UserRole,
} from '@belleza-ya/shared';

export type DataSourceMode = 'api' | 'preview';

export interface DemoCredentialHint {
  readonly label: string;
  readonly role: UserRole;
  readonly roleSummary: string;
  readonly tenantSlug: string;
  readonly email: string;
  readonly password: string;
}

export interface VerticalBrandThemePreset {
  readonly id: TenantBrandThemeId;
  readonly label: string;
  readonly description: string;
  readonly previewSwatchHex: string;
}

export interface VerticalCopyPreset {
  readonly vertical: BusinessVertical;
  readonly brandTitle: string;
  readonly brandSubtitle: string;
  readonly footerNote: string;
  readonly businessSingular: string;
  readonly businessPlural: string;
  readonly specialistSingular: string;
  readonly specialistPlural: string;
  readonly stationLabel: string;
  readonly bookingEyebrow: string;
  readonly bookingDefaultTitle: string;
  readonly panelDefaultTitle: string;
  readonly defaultTenantSlug: string;
  readonly defaultEmailHint: string;
  readonly clientDemoPhones: readonly { readonly phone: string; readonly label: string }[];
  readonly staffDemoCredentials: readonly DemoCredentialHint[];
  readonly loyaltyUnitPlural: string;
  readonly availableThemes: readonly VerticalBrandThemePreset[];
  readonly adminRouteLabel: string;
  readonly adminRouteHash: string;
  readonly clientRouteHash: string;
}

export interface TenantBootstrapData {
  readonly tenant: TenantPublicSummary;
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly roster: readonly BarberRosterDto[];
}

export interface BookingInput {
  readonly tenantSlug: string;
  readonly serviceId: string;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail?: string | null;
  readonly paymentMethod: PaymentMethod;
  /** Products the client wants set aside for the visit. */
  readonly products?: readonly ProductLine[];
  readonly consentAccepted: boolean;
  readonly _hp_website: string;
}

export interface BookingReceipt {
  readonly appointment: AppointmentDto;
  readonly loyalty: LoyaltyState;
  readonly tenantName: string;
  readonly nequiQrPhone: string | null;
}

export interface RosterUpdateInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly workDate: string;
  readonly isWorkingToday: boolean;
  readonly canAcceptAppointments?: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
}

export interface ChairBlockInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly workDate: string;
  readonly startTime: string;
  readonly durationMinutes: number;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export interface CheckoutProductLine {
  readonly catalogItemId: string;
  readonly quantity: number;
}

export interface CheckoutInput {
  readonly tenantId: string;
  readonly appointmentId: string;
  readonly extraProducts: readonly CheckoutProductLine[];
  readonly tipCents: number;
  readonly paymentMethod: PaymentMethod;
  readonly applyFreeReward: boolean;
  /** Whoever charges confirms the booking deposit really arrived. */
  readonly depositReceived: boolean;
  readonly chargedById: string;
}

export interface StatusUpdateInput {
  readonly tenantId: string;
  readonly appointmentId: string;
  readonly status: AppointmentStatus;
}

export interface LoginInput {
  readonly tenantSlug?: string | undefined;
  readonly email: string;
  readonly password: string;
}

export type BookingStep = 1 | 2 | 3 | 4;

export interface WorkspaceViewer {
  readonly role: UserRole;
  readonly canAcceptAppointments: boolean;
}

export interface BarberWorkspaceData {
  /** Current permissions, which the owner may have changed since login. */
  readonly viewer: WorkspaceViewer;
  readonly tenant: TenantPublicSummary;
  readonly roster: readonly BarberRosterDto[];
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
  readonly reviewsSummary: TenantReviewsSummaryDto;
  readonly automationSummary: AutomationSummaryDto;
  readonly internalOps?: InternalOperationsDto | undefined;
}

export interface SettingsUpdateRequest {
  readonly session: AuthSessionDto;
  readonly patch: UpdateTenantSettingsPayload;
}

export interface CatalogCreateRequest {
  readonly session: AuthSessionDto;
  readonly item: CreateCatalogItemPayload;
}
