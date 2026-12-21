export interface MaintenanceStatusDto {
  readonly active: boolean;
  readonly message: string;
  readonly estimatedReturnAt: string | null;
  readonly updatedAt: string;
}

export interface MaintenanceToggleInput {
  readonly active: boolean;
  readonly message?: string;
  readonly estimatedReturnAt?: string | null;
}
