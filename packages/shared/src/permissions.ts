import { UserRole } from './enums.js';

/** Runs the shop day to day: everyone's bookings, charging, shifts, blocked hours and supplies. */
export function canManageShop(role: UserRole): boolean {
  return role === UserRole.OWNER || role === UserRole.MANAGER;
}

/** Shop income, everyone's commissions, expenses, prices and settings belong to the owner alone. */
export function canSeeIncome(role: UserRole): boolean {
  return role === UserRole.OWNER;
}

export type DelegableRole = typeof UserRole.MANAGER | typeof UserRole.STAFF;

export function isDelegableRole(role: unknown): role is DelegableRole {
  return role === UserRole.MANAGER || role === UserRole.STAFF;
}
