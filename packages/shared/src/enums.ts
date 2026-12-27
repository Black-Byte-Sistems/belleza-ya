export const UserRole = {
  SUPER_ADMIN: 'super_admin',
  OWNER: 'owner',
  MANAGER: 'manager',
  STAFF: 'staff',
  COURIER: 'courier',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const AppointmentStatus = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
} as const;
export type AppointmentStatus =
  (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const PaymentMethod = {
  WOMPI: 'wompi',
  NEQUI_BUSINESS: 'nequi_business',
  NEQUI_STAFF: 'nequi_staff',
  CASH: 'cash',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentStatus = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const CatalogItemType = {
  SERVICE: 'service',
  PRODUCT: 'product',
} as const;
export type CatalogItemType =
  (typeof CatalogItemType)[keyof typeof CatalogItemType];

export const InventoryMovementType = {
  ENTRY: 'entry',
  SALE: 'sale',
  ADJUSTMENT: 'adjustment',
  RESERVE: 'reserve',
  RELEASE: 'release',
} as const;
export type InventoryMovementType =
  (typeof InventoryMovementType)[keyof typeof InventoryMovementType];

export const ScheduleBlockReason = {
  LUNCH: 'lunch',
  WALK_IN: 'walk_in',
  PERSONAL: 'personal',
} as const;
export type ScheduleBlockReason =
  (typeof ScheduleBlockReason)[keyof typeof ScheduleBlockReason];

export const MembershipPlanCode = {
  BASIC: 'basic',
  PRO: 'pro',
} as const;
export type MembershipPlanCode =
  (typeof MembershipPlanCode)[keyof typeof MembershipPlanCode];

export const BillingInterval = {
  MONTHLY: 'monthly',
  ANNUAL: 'annual',
} as const;
export type BillingInterval =
  (typeof BillingInterval)[keyof typeof BillingInterval];

export const SubscriptionStatus = {
  TRIAL: 'trial',
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  SUSPENDED: 'suspended',
} as const;
export type SubscriptionStatus =
  (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const DeliveryStatus = {
  REQUESTED: 'requested',
  ASSIGNED: 'assigned',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
} as const;
export type DeliveryStatus =
  (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

export const BusinessVertical = {
  BARBER: 'barber',
  NAILS_BEAUTY: 'nails_beauty',
} as const;
export type BusinessVertical =
  (typeof BusinessVertical)[keyof typeof BusinessVertical];

export const TenantBrandThemeId = {
  NEON_BARBER: 'neon_barber',
  OBSIDIAN_GOLD: 'obsidian_gold',
  ATELIER_ROSE: 'atelier_rose',
  SAGE_STUDIO: 'sage_studio',
} as const;
export type TenantBrandThemeId =
  (typeof TenantBrandThemeId)[keyof typeof TenantBrandThemeId];

export const AutomationKind = {
  REMINDER_24H: 'reminder_24h',
  REMINDER_2H: 'reminder_2h',
  REVIEW_REQUEST: 'review_request',
  REACTIVATION_30D: 'reactivation_30d',
} as const;
export type AutomationKind = (typeof AutomationKind)[keyof typeof AutomationKind];
