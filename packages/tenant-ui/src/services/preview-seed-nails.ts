import {
  AppointmentStatus,
  BusinessVertical,
  CatalogItemType,
  PaymentMethod,
  PaymentStatus,
  ScheduleBlockReason,
  TenantBrandThemeId,
  UserRole,
  type AppointmentDto,
  type CatalogItemDto,
  type StaffBlockDto,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { addMinutesIso, toLocalIso } from './format.js';
import type { PreviewStaffRecord } from './preview-seed-barber.js';

export function buildNailsPreviewSeed(today: string) {
  const slot = (time: string, mins: number) => {
    const startIso = toLocalIso(today, time);
    return { startIso, endIso: addMinutesIso(startIso, mins) };
  };

  const tenants: TenantPublicSummary[] = [
    {
      id: 't-luna',
      slug: 'atelier-luna-nails',
      vertical: BusinessVertical.NAILS_BEAUTY,
      businessName: 'Atelier Luna Nails & Lashes',
      loyaltyThreshold: 5,
      openDaysLabel: 'Martes a domingo',
      hoursLabel: '09:00 - 19:00',
      acceptsWompi: true,
      nequiQrPhone: '318 654 3210',
      branding: {
        themeId: TenantBrandThemeId.ATELIER_ROSE,
        accentHex: null,
        logoUrl: null,
        tagline: 'Semipermanente, acrílico esculpido y diseño personalizado',
        customFields: { especialidad: 'Uñas acrílicas y Soft Gel', retiro_esmaltado: 'Incluido con cita' },
      },
    },
    {
      id: 't-musa',
      slug: 'musa-lash-studio',
      vertical: BusinessVertical.NAILS_BEAUTY,
      businessName: 'Musa Estudio de Uñas & Maquillaje',
      loyaltyThreshold: 5,
      openDaysLabel: 'Lunes a sábado',
      hoursLabel: '09:30 - 18:30',
      acceptsWompi: false,
      nequiQrPhone: '320 876 5432',
      branding: {
        themeId: TenantBrandThemeId.SAGE_STUDIO,
        accentHex: null,
        logoUrl: null,
        tagline: 'Cejas HD, pestañas pelo a pelo y maquillaje social',
        customFields: { cabina_privada: 'Disponible para novias' },
      },
    },
  ];

  const catalog: CatalogItemDto[] = [
    { id: 's-lun-1', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Semipermanente manos', durationMinutes: 60, salePriceCents: 45000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-lun-2', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Acrílicas esculpidas + diseño', durationMinutes: 120, salePriceCents: 95000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-lun-3', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Manos + Pedicure Spa', durationMinutes: 120, salePriceCents: 85000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-lun-4', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Lifting de pestañas & Cejas', durationMinutes: 75, salePriceCents: 65000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-lun-1', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Aceite de cutícula', durationMinutes: null, salePriceCents: 22000_00, stockQuantity: 14, lowStockAlert: false },
    { id: 'p-lun-2', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Sérum fortalecedor', durationMinutes: null, salePriceCents: 34000_00, stockQuantity: 6, lowStockAlert: false },
    { id: 'p-lun-3', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Crema karité manos', durationMinutes: null, salePriceCents: 28000_00, stockQuantity: 2, lowStockAlert: true },
    { id: 's-mus-1', tenantId: 't-musa', itemType: CatalogItemType.SERVICE, name: 'Extensión Soft Gel', durationMinutes: 120, salePriceCents: 110000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-mus-2', tenantId: 't-musa', itemType: CatalogItemType.SERVICE, name: 'Maquillaje social', durationMinutes: 90, salePriceCents: 130000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-mus-1', tenantId: 't-musa', itemType: CatalogItemType.PRODUCT, name: 'Primer adherente', durationMinutes: null, salePriceCents: 25000_00, stockQuantity: 8, lowStockAlert: false },
  ];

  const staff: PreviewStaffRecord[] = [
    { id: 'u-valentina', tenantId: 't-luna', fullName: 'Valentina Gómez', role: UserRole.OWNER, canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1500, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00', email: 'valentina@lunanails.co', password: 'demo1234' },
    { id: 'u-camila-r', tenantId: 't-luna', fullName: 'Camila Rojas', role: UserRole.STAFF, canAcceptAppointments: true, serviceCommissionBps: 4500, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '18:00', email: 'camila@lunanails.co', password: 'demo1234' },
    { id: 'u-daniela', tenantId: 't-luna', fullName: 'Daniela Ortiz', role: UserRole.STAFF, canAcceptAppointments: true, serviceCommissionBps: 4500, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '19:00', email: 'daniela@lunanails.co', password: 'demo1234' },
    { id: 'u-carolina', tenantId: 't-musa', fullName: 'Carolina Pineda', role: UserRole.OWNER, canAcceptAppointments: false, serviceCommissionBps: 5000, productCommissionBps: 1500, workDate: today, isWorkingToday: false, shiftStart: '09:30', shiftEnd: '18:30', email: 'carolina@musastudio.co', password: 'demo1234' },
    { id: 'u-mariana', tenantId: 't-musa', fullName: 'Mariana Díaz', role: UserRole.STAFF, canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1200, workDate: today, isWorkingToday: true, shiftStart: '09:30', shiftEnd: '18:30', email: 'mariana@musastudio.co', password: 'demo1234' },
  ];

  const appointments: AppointmentDto[] = [
    { id: 'a-n1', tenantId: 't-luna', staffId: 'u-valentina', staffName: 'Valentina Gómez', customerName: 'Laura Herrera', customerPhone: '3107778899', serviceId: 's-lun-2', serviceName: 'Acrílicas esculpidas + diseño', ...slot('09:00', 120), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PAID, servicePriceCents: 95000_00, extrasTotalCents: 22000_00, tipCents: 8000_00, totalCents: 125000_00, freeRewardApplied: false },
    { id: 'a-n2', tenantId: 't-luna', staffId: 'u-camila-r', staffName: 'Camila Rojas', customerName: 'Paula Jiménez', customerPhone: '3152223344', serviceId: 's-lun-1', serviceName: 'Semipermanente manos', ...slot('10:00', 60), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_STAFF, paymentStatus: PaymentStatus.PAID, servicePriceCents: 45000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 45000_00, freeRewardApplied: false },
    { id: 'a-n3', tenantId: 't-luna', staffId: 'u-valentina', staffName: 'Valentina Gómez', customerName: 'Natalia Pardo', customerPhone: '3107778899', serviceId: 's-lun-3', serviceName: 'Manos + Pedicure Spa', ...slot('14:00', 120), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 85000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 85000_00, freeRewardApplied: false },
    { id: 'a-n4', tenantId: 't-musa', staffId: 'u-mariana', staffName: 'Mariana Díaz', customerName: 'Valeria Ruiz', customerPhone: '3152223344', serviceId: 's-mus-1', serviceName: 'Extensión Soft Gel', ...slot('10:30', 120), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 110000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 110000_00, freeRewardApplied: false },
  ];

  const blocks: StaffBlockDto[] = [
    { id: 'b-n1', tenantId: 't-luna', staffId: 'u-valentina', ...slot('12:30', 60), reason: ScheduleBlockReason.LUNCH, notes: 'Almuerzo y esterilización' },
  ];

  return { tenants, catalog, staff, appointments, blocks };
}
