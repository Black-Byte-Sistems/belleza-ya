import { BusinessVertical, UserRole } from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../types/index.js';

export function getRoleLabel(role: UserRole, preset: VerticalCopyPreset): string {
  const feminine = preset.vertical === BusinessVertical.NAILS_BEAUTY;
  if (role === UserRole.OWNER) return feminine ? 'Dueña' : 'Dueño';
  if (role === UserRole.MANAGER) return feminine ? 'Encargada' : 'Encargado';
  return preset.specialistSingular;
}
