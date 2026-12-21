import type { AutomationKind, BusinessVertical, UserRole } from './enums.js';

export interface AuthSessionUser {
  readonly id: string;
  readonly tenantId: string;
  readonly tenantSlug: string;
  readonly vertical: BusinessVertical;
  readonly businessName: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly specialty?: string | null;
  readonly avatarUrl?: string | null;
  readonly canAcceptAppointments: boolean;
}

export interface AuthSessionDto {
  readonly token: string;
  readonly user: AuthSessionUser;
}

export interface ApiHealthResponse {
  readonly status: 'ok';
  readonly service: string;
  readonly environment: string;
  readonly timestampIso: string;
}

export interface ClientReviewDto {
  readonly id: string;
  readonly tenantId: string;
  readonly appointmentId: string;
  readonly staffId: string;
  readonly staffName: string;
  readonly customerName: string;
  readonly rating: number;
  readonly comment: string;
  readonly verifiedVisit: true;
  readonly createdAtIso: string;
}

export interface TenantReviewsSummaryDto {
  readonly averageRating: number;
  readonly totalReviews: number;
  readonly reviews: readonly ClientReviewDto[];
}

export interface ReviewPromptDetailsDto {
  readonly valid: true;
  readonly alreadyReviewed: boolean;
  readonly tenantSlug: string;
  readonly businessName: string;
  readonly vertical: BusinessVertical;
  readonly staffName: string;
  readonly serviceName: string;
  readonly customerFirstName: string;
}

export interface CreateClientReviewPayload {
  readonly rating: number;
  readonly comment: string;
}

export interface AutomationLogDto {
  readonly id: string;
  readonly tenantId: string;
  readonly customerId: string;
  readonly appointmentId: string | null;
  readonly kind: AutomationKind;
  readonly channel: 'email' | 'webhook' | 'log';
  readonly recipient: string;
  readonly status: 'queued' | 'sent' | 'skipped';
  readonly returnedAppointmentId: string | null;
  readonly sentAtIso: string;
}

export interface AutomationSummaryDto {
  readonly reminders24hCount: number;
  readonly reminders2hCount: number;
  readonly reviewRequestsCount: number;
  readonly reactivationSentCount: number;
  readonly reactivationReturnedCount: number;
  readonly pendingRemindersCount: number;
  readonly pendingReactivationCount: number;
  readonly recentLogs: readonly AutomationLogDto[];
}

export interface UpdateStaffProfilePayload {
  readonly staffId: string;
  readonly specialty?: string | null | undefined;
  readonly avatarUrl?: string | null | undefined;
}
