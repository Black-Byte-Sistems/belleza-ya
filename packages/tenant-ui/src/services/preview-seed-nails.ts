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
import { shiftDateKey } from './calendar-grid.js';
import { addMinutesIso, toLocalIso } from './format.js';
import type { PreviewStaffRecord } from './preview-seed-barber.js';

export function buildNailsPreviewSeed(today: string) {
  const slot = (time: string, mins: number, daysOffset = 0) => {
    const startIso = toLocalIso(shiftDateKey(today, daysOffset), time);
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
      nequiQrPhone: null,
      whatsappPhone: null,
      depositPercent: 30,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Calle+85+%2314-32+Bogota',
      remindersEnabled: true,
      reviewsEnabled: true,
      reactivationDays: 30,
      branding: {
        themeId: TenantBrandThemeId.ATELIER_ROSE,
        accentHex: null,
        logoUrl: null,
        tagline: 'Semipermanente, acrílico esculpido y diseño personalizado',
        customFields: { especialidad: 'Uñas acrílicas y Soft Gel', retiro_esmaltado: 'Incluido con cita', direccion: 'Calle 85 #14-32 · Bogotá' },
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
      nequiQrPhone: null,
      whatsappPhone: null,
      depositPercent: 0,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Av+Jardin+%2339-14+Medellin',
      remindersEnabled: true,
      reviewsEnabled: true,
      reactivationDays: 30,
      branding: {
        themeId: TenantBrandThemeId.SAGE_STUDIO,
        accentHex: null,
        logoUrl: null,
        tagline: 'Cejas HD, pestañas pelo a pelo y maquillaje social',
        customFields: { cabina_privada: 'Disponible para novias', direccion: 'Av. Jardín #39-14 · Medellín' },
      },
    },
  ];

  const catalog: CatalogItemDto[] = [
    { id: 's-lun-1', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Semipermanente manos', durationMinutes: 60, salePriceCents: 45000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-lun-2', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Acrílicas esculpidas + diseño', durationMinutes: 120, salePriceCents: 95000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-lun-3', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Manos + Pedicure Spa', durationMinutes: 120, salePriceCents: 85000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-lun-4', tenantId: 't-luna', itemType: CatalogItemType.SERVICE, name: 'Lifting de pestañas & Cejas', durationMinutes: 75, salePriceCents: 65000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-lun-1', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Perfume Bruma Vainilla & Rosa', durationMinutes: null, salePriceCents: 78000_00, stockQuantity: 8, lowStockAlert: false, imageUrl: '/media/products/bruma-vainilla.jpg' },
    { id: 'p-lun-2', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Crema karité manos y cutículas', durationMinutes: null, salePriceCents: 28000_00, stockQuantity: 10, lowStockAlert: false, imageUrl: '/media/products/crema-karite.jpg' },
    { id: 'p-lun-3', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Aceite de cutícula botánico', durationMinutes: null, salePriceCents: 22000_00, stockQuantity: 14, lowStockAlert: false, imageUrl: '/media/products/aceite-cuticula.jpg' },
    { id: 'p-lun-4', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Sérum fortalecedor keratina', durationMinutes: null, salePriceCents: 34000_00, stockQuantity: 6, lowStockAlert: false, imageUrl: '/media/products/serum-keratina.jpg' },
    { id: 'p-lun-5', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Kit cuidado Soft Gel en casa', durationMinutes: null, salePriceCents: 52000_00, stockQuantity: 5, lowStockAlert: false, imageUrl: '/media/products/kit-softgel.jpg' },
    { id: 'p-lun-6', tenantId: 't-luna', itemType: CatalogItemType.PRODUCT, name: 'Bálsamo labial gloss satinado', durationMinutes: null, salePriceCents: 24000_00, stockQuantity: 2, lowStockAlert: true, imageUrl: '/media/products/balsamo-gloss.jpg' },
    { id: 's-mus-1', tenantId: 't-musa', itemType: CatalogItemType.SERVICE, name: 'Extensión Soft Gel', durationMinutes: 120, salePriceCents: 110000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-mus-2', tenantId: 't-musa', itemType: CatalogItemType.SERVICE, name: 'Maquillaje social', durationMinutes: 90, salePriceCents: 130000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-mus-1', tenantId: 't-musa', itemType: CatalogItemType.PRODUCT, name: 'Primer adherente', durationMinutes: null, salePriceCents: 25000_00, stockQuantity: 8, lowStockAlert: false },
  ];

  const staff: PreviewStaffRecord[] = [
    { id: 'u-valentina', tenantId: 't-luna', fullName: 'Valentina Gómez', role: UserRole.OWNER, specialty: 'Nail artist & Soft Gel', avatarUrl: '/media/staff/valentina.jpg', canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1500, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00', email: 'valentina@lunanails.co', password: 'demo1234' },
    { id: 'u-camila-r', tenantId: 't-luna', fullName: 'Camila Rojas', role: UserRole.STAFF, specialty: 'Manicure spa & semipermanente', avatarUrl: '/media/staff/camila.jpg', canAcceptAppointments: true, serviceCommissionBps: 4500, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '18:00', email: 'camila@lunanails.co', password: 'demo1234' },
    { id: 'u-daniela', tenantId: 't-luna', fullName: 'Daniela Ortiz', role: UserRole.STAFF, specialty: 'Cejas HD & lifting de pestañas', avatarUrl: '/media/staff/daniela.jpg', canAcceptAppointments: true, serviceCommissionBps: 4500, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '19:00', email: 'daniela@lunanails.co', password: 'demo1234' },
    { id: 'u-carolina', tenantId: 't-musa', fullName: 'Carolina Pineda', role: UserRole.OWNER, specialty: 'Maquillaje social & novias', avatarUrl: null, canAcceptAppointments: false, serviceCommissionBps: 5000, productCommissionBps: 1500, workDate: today, isWorkingToday: false, shiftStart: '09:30', shiftEnd: '18:30', email: 'carolina@musastudio.co', password: 'demo1234' },
    { id: 'u-mariana', tenantId: 't-musa', fullName: 'Mariana Díaz', role: UserRole.STAFF, specialty: 'Pestañas pelo a pelo & brow lamination', avatarUrl: '/media/staff/mariana.jpg', canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1200, workDate: today, isWorkingToday: true, shiftStart: '09:30', shiftEnd: '18:30', email: 'mariana@musastudio.co', password: 'demo1234' },
  ];

  const appointments: AppointmentDto[] = [
    { id: 'a-n1', tenantId: 't-luna', staffId: 'u-valentina', staffName: 'Valentina Gómez', customerName: 'Laura Herrera', customerPhone: '3107778899', customerEmail: null, serviceId: 's-lun-2', serviceName: 'Acrílicas esculpidas + diseño', ...slot('09:00', 120), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PAID, servicePriceCents: 95000_00, depositCents: 28500_00, balanceDueCents: 0, extrasTotalCents: 22000_00, tipCents: 8000_00, totalCents: 125000_00, freeRewardApplied: false, reviewToken: 'rv-luna-laura-1' },
    { id: 'a-n2', tenantId: 't-luna', staffId: 'u-camila-r', staffName: 'Camila Rojas', customerName: 'Paula Jiménez', customerPhone: '3152223344', customerEmail: null, serviceId: 's-lun-1', serviceName: 'Semipermanente manos', ...slot('10:00', 60), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_STAFF, paymentStatus: PaymentStatus.PAID, servicePriceCents: 45000_00, depositCents: 13500_00, balanceDueCents: 0, extrasTotalCents: 0, tipCents: 0, totalCents: 45000_00, freeRewardApplied: false, reviewToken: 'rv-luna-paula-2' },
    { id: 'a-n3', tenantId: 't-luna', staffId: 'u-valentina', staffName: 'Valentina Gómez', customerName: 'Natalia Pardo', customerPhone: '3107778899', customerEmail: 'natalia@cliente.co', serviceId: 's-lun-3', serviceName: 'Manos + Pedicure Spa', ...slot('14:00', 120), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 85000_00, depositCents: 0, balanceDueCents: 85000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 85000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-n-hist-1', tenantId: 't-luna', staffId: 'u-valentina', staffName: 'Valentina Gómez', customerName: 'Sofía Benítez', customerPhone: '3181122334', customerEmail: null, serviceId: 's-lun-2', serviceName: 'Acrílicas esculpidas + diseño', ...slot('10:00', 120, -1), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PAID, servicePriceCents: 95000_00, depositCents: 28500_00, balanceDueCents: 0, extrasTotalCents: 28000_00, tipCents: 5000_00, totalCents: 128000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-n-hist-2', tenantId: 't-luna', staffId: 'u-camila-r', staffName: 'Camila Rojas', customerName: 'Juliana López', customerPhone: '3194455667', customerEmail: null, serviceId: 's-lun-1', serviceName: 'Semipermanente manos', ...slot('15:00', 60, -3), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PAID, servicePriceCents: 45000_00, depositCents: 0, balanceDueCents: 0, extrasTotalCents: 0, tipCents: 4000_00, totalCents: 49000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-n-next-1', tenantId: 't-luna', staffId: 'u-valentina', staffName: 'Valentina Gómez', customerName: 'Isabella Moreno', customerPhone: '3112233445', customerEmail: 'isabella@cliente.co', serviceId: 's-lun-4', serviceName: 'Lifting de pestañas & Cejas', ...slot('11:00', 75, 1), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.WOMPI, paymentStatus: PaymentStatus.PAID, servicePriceCents: 65000_00, depositCents: 19500_00, balanceDueCents: 45500_00, extrasTotalCents: 0, tipCents: 0, totalCents: 65000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-n-next-2', tenantId: 't-luna', staffId: 'u-camila-r', staffName: 'Camila Rojas', customerName: 'Mariana Castro', customerPhone: '3123344556', customerEmail: null, serviceId: 's-lun-1', serviceName: 'Semipermanente manos', ...slot('13:30', 60, 2), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 45000_00, depositCents: 13500_00, balanceDueCents: 31500_00, extrasTotalCents: 0, tipCents: 0, totalCents: 45000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-n4', tenantId: 't-musa', staffId: 'u-mariana', staffName: 'Mariana Díaz', customerName: 'Valeria Ruiz', customerPhone: '3152223344', customerEmail: null, serviceId: 's-mus-1', serviceName: 'Extensión Soft Gel', ...slot('10:30', 120), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 110000_00, depositCents: 0, balanceDueCents: 110000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 110000_00, freeRewardApplied: false, reviewToken: null },
  ];

  const blocks: StaffBlockDto[] = [
    { id: 'b-n1', tenantId: 't-luna', staffId: 'u-valentina', ...slot('12:30', 60), reason: ScheduleBlockReason.LUNCH, notes: 'Almuerzo y esterilización' },
  ];

  return { tenants, catalog, staff, appointments, blocks };
}
