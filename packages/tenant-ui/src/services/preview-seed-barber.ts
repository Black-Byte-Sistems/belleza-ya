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
  type BarberRosterDto,
  type CatalogItemDto,
  type StaffBlockDto,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { shiftDateKey } from './calendar-grid.js';
import { addMinutesIso, toLocalIso } from './format.js';

export interface PreviewStaffRecord extends BarberRosterDto {
  readonly email: string;
  readonly password: string;
}

export function buildBarberPreviewSeed(today: string) {
  const slot = (time: string, mins: number, daysOffset = 0) => {
    const startIso = toLocalIso(shiftDateKey(today, daysOffset), time);
    return { startIso, endIso: addMinutesIso(startIso, mins) };
  };

  const tenants: TenantPublicSummary[] = [
    {
      id: 't-esquina',
      slug: 'barberia-la-esquina',
      vertical: BusinessVertical.BARBER,
      businessName: 'Barbería La Esquina',
      loyaltyThreshold: 5,
      openDaysLabel: 'Lunes a domingo',
      hoursLabel: '09:00 - 19:00',
      acceptsWompi: true,
      nequiQrPhone: null,
      whatsappPhone: null,
      depositPercent: 30,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Calle+70+%235-21+Bogota',
      remindersEnabled: true,
      reviewsEnabled: true,
      reactivationDays: 30,
      branding: {
        themeId: TenantBrandThemeId.NEON_BARBER,
        accentHex: null,
        logoUrl: null,
        tagline: 'Fade clásico, barba y estilo urbano',
        customFields: { especialidad: 'Barbería tradicional y fades', direccion: 'Calle 70 #5-21, Local 3 · Bogotá' },
      },
    },
    {
      id: 't-real',
      slug: 'studio-corte-real',
      vertical: BusinessVertical.BARBER,
      businessName: 'Studio Corte Real',
      loyaltyThreshold: 5,
      openDaysLabel: 'Martes a domingo',
      hoursLabel: '10:00 - 20:00',
      acceptsWompi: false,
      nequiQrPhone: null,
      whatsappPhone: null,
      depositPercent: 0,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Cra+43A+%2310-18+Medellin',
      remindersEnabled: true,
      reviewsEnabled: true,
      reactivationDays: 30,
      branding: {
        themeId: TenantBrandThemeId.OBSIDIAN_GOLD,
        accentHex: null,
        logoUrl: null,
        tagline: 'Estudio masculino y perfilado ejecutivo',
        customFields: { direccion: 'Cra. 43A #10-18 · Medellín' },
      },
    },
  ];

  const catalog: CatalogItemDto[] = [
    { id: 's-esq-1', tenantId: 't-esquina', itemType: CatalogItemType.SERVICE, name: 'Corte clásico', durationMinutes: 30, salePriceCents: 25000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-esq-2', tenantId: 't-esquina', itemType: CatalogItemType.SERVICE, name: 'Corte y barba', durationMinutes: 60, salePriceCents: 38000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-esq-3', tenantId: 't-esquina', itemType: CatalogItemType.SERVICE, name: 'Barba con toalla', durationMinutes: 30, salePriceCents: 18000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-esq-1', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Perfume Oud Nocturno 100ml', durationMinutes: null, salePriceCents: 85000_00, stockQuantity: 6, lowStockAlert: false, imageUrl: '/media/products/perfume-oud.jpg' },
    { id: 'p-esq-2', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Gorra Street Negra Bordada', durationMinutes: null, salePriceCents: 48000_00, stockQuantity: 9, lowStockAlert: false, imageUrl: '/media/products/gorra-street.jpg' },
    { id: 'p-esq-3', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Cera mate fijación alta 100g', durationMinutes: null, salePriceCents: 18000_00, stockQuantity: 12, lowStockAlert: false, imageUrl: '/media/products/cera-mate.jpg' },
    { id: 'p-esq-4', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Aceite de barba cedro & ámbar', durationMinutes: null, salePriceCents: 24000_00, stockQuantity: 7, lowStockAlert: false, imageUrl: '/media/products/aceite-barba.jpg' },
    { id: 'p-esq-5', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Crema aftershave fría', durationMinutes: null, salePriceCents: 26000_00, stockQuantity: 5, lowStockAlert: false, imageUrl: '/media/products/crema-aftershave.jpg' },
    { id: 'p-esq-6', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Pomada brillo fuerte', durationMinutes: null, salePriceCents: 20000_00, stockQuantity: 2, lowStockAlert: true, imageUrl: '/media/products/pomada-brillo.jpg' },
    { id: 's-real-1', tenantId: 't-real', itemType: CatalogItemType.SERVICE, name: 'Fade de autor', durationMinutes: 30, salePriceCents: 32000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-real-2', tenantId: 't-real', itemType: CatalogItemType.SERVICE, name: 'Corte y perfilado', durationMinutes: 60, salePriceCents: 45000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-real-1', tenantId: 't-real', itemType: CatalogItemType.PRODUCT, name: 'Polvo texturizador', durationMinutes: null, salePriceCents: 26000_00, stockQuantity: 3, lowStockAlert: true },
    { id: 'p-real-2', tenantId: 't-real', itemType: CatalogItemType.PRODUCT, name: 'Bálsamo hidratante', durationMinutes: null, salePriceCents: 24000_00, stockQuantity: 9, lowStockAlert: false },
  ];

  const staff: PreviewStaffRecord[] = [
    { id: 'u-andres', tenantId: 't-esquina', fullName: 'Andrés Ramírez', role: UserRole.OWNER, specialty: 'Maestro fade & navaja', avatarUrl: '/media/staff/andres.jpg', canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00', email: 'andres@laesquina.co', password: 'demo1234' },
    { id: 'u-camilo', tenantId: 't-esquina', fullName: 'Camilo Torres', role: UserRole.STAFF, specialty: 'Fades urbanos y diseño', avatarUrl: '/media/staff/camilo.jpg', canAcceptAppointments: true, serviceCommissionBps: 4500, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00', email: 'camilo@laesquina.co', password: 'demo1234' },
    { id: 'u-yeison', tenantId: 't-esquina', fullName: 'Yeison Morales', role: UserRole.STAFF, specialty: 'Barba ritual & perfilado', avatarUrl: '/media/staff/yeison.jpg', canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1500, workDate: today, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '19:00', email: 'yeison@laesquina.co', password: 'demo1234' },
    { id: 'u-mateo', tenantId: 't-real', fullName: 'Mateo Mejía', role: UserRole.OWNER, specialty: 'Dirección & corte clásico', avatarUrl: null, canAcceptAppointments: false, serviceCommissionBps: 5500, productCommissionBps: 1500, workDate: today, isWorkingToday: false, shiftStart: '10:00', shiftEnd: '20:00', email: 'mateo@cortereal.co', password: 'demo1234' },
    { id: 'u-sofia', tenantId: 't-real', fullName: 'Sofía Mendoza', role: UserRole.STAFF, specialty: 'Tijera editorial & textura', avatarUrl: '/media/staff/sofia.jpg', canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1200, workDate: today, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '20:00', email: 'sofia@cortereal.co', password: 'demo1234' },
  ];

  const appointments: AppointmentDto[] = [
    { id: 'a-1', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Kevin Duarte', customerPhone: '3001234567', customerEmail: null, serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('09:00', 30), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PAID, servicePriceCents: 25000_00, depositCents: 0, balanceDueCents: 0, extrasTotalCents: 18000_00, tipCents: 5000_00, totalCents: 48000_00, freeRewardApplied: false, reviewToken: 'rv-esquina-kevin-1' },
    { id: 'a-2', tenantId: 't-esquina', staffId: 'u-camilo', staffName: 'Camilo Torres', customerName: 'Santiago Ríos', customerPhone: '3009876543', customerEmail: null, serviceId: 's-esq-2', serviceName: 'Corte y barba', ...slot('10:00', 60), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_STAFF, paymentStatus: PaymentStatus.PAID, servicePriceCents: 38000_00, depositCents: 11400_00, balanceDueCents: 0, extrasTotalCents: 0, tipCents: 0, totalCents: 38000_00, freeRewardApplied: false, reviewToken: 'rv-esquina-santiago-2' },
    { id: 'a-3', tenantId: 't-esquina', staffId: 'u-yeison', staffName: 'Yeison Morales', customerName: 'Óscar Gómez', customerPhone: '3115550192', customerEmail: null, serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('10:30', 30), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.WOMPI, paymentStatus: PaymentStatus.PAID, servicePriceCents: 25000_00, depositCents: 7500_00, balanceDueCents: 0, extrasTotalCents: 0, tipCents: 3000_00, totalCents: 28000_00, freeRewardApplied: false, reviewToken: 'rv-esquina-oscar-3' },
    { id: 'a-4', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Julián Pérez', customerPhone: '3009876543', customerEmail: 'julian@cliente.co', serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('14:00', 30), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 25000_00, depositCents: 0, balanceDueCents: 25000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 25000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-5', tenantId: 't-esquina', staffId: 'u-camilo', staffName: 'Camilo Torres', customerName: 'David Muñoz', customerPhone: '3001234567', customerEmail: 'david@cliente.co', serviceId: 's-esq-2', serviceName: 'Corte y barba', ...slot('15:00', 60), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 38000_00, depositCents: 11400_00, balanceDueCents: 26600_00, extrasTotalCents: 0, tipCents: 0, totalCents: 38000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-hist-1', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Mateo Londoño', customerPhone: '3004411223', customerEmail: null, serviceId: 's-esq-2', serviceName: 'Corte y barba', ...slot('11:00', 60, -1), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PAID, servicePriceCents: 38000_00, depositCents: 0, balanceDueCents: 0, extrasTotalCents: 18000_00, tipCents: 4000_00, totalCents: 60000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-hist-2', tenantId: 't-esquina', staffId: 'u-camilo', staffName: 'Camilo Torres', customerName: 'Sebastián Díaz', customerPhone: '3128899001', customerEmail: null, serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('16:00', 30, -2), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PAID, servicePriceCents: 25000_00, depositCents: 0, balanceDueCents: 0, extrasTotalCents: 0, tipCents: 3000_00, totalCents: 28000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-hist-3', tenantId: 't-esquina', staffId: 'u-yeison', staffName: 'Yeison Morales', customerName: 'Juan Pablo Vera', customerPhone: '3147722334', customerEmail: null, serviceId: 's-esq-3', serviceName: 'Barba con toalla', ...slot('14:30', 30, -4), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.WOMPI, paymentStatus: PaymentStatus.PAID, servicePriceCents: 18000_00, depositCents: 5400_00, balanceDueCents: 0, extrasTotalCents: 24000_00, tipCents: 0, totalCents: 42000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-next-1', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Esteban Cardona', customerPhone: '3163322110', customerEmail: 'esteban@cliente.co', serviceId: 's-esq-2', serviceName: 'Corte y barba', ...slot('10:00', 60, 1), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.WOMPI, paymentStatus: PaymentStatus.PAID, servicePriceCents: 38000_00, depositCents: 11400_00, balanceDueCents: 26600_00, extrasTotalCents: 0, tipCents: 0, totalCents: 38000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-next-2', tenantId: 't-esquina', staffId: 'u-camilo', staffName: 'Camilo Torres', customerName: 'Cristian Rojas', customerPhone: '3179900112', customerEmail: null, serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('11:30', 30, 1), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 25000_00, depositCents: 0, balanceDueCents: 25000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 25000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-next-3', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Alejandro Silva', customerPhone: '3105544332', customerEmail: null, serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('15:00', 30, 3), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 25000_00, depositCents: 7500_00, balanceDueCents: 17500_00, extrasTotalCents: 0, tipCents: 0, totalCents: 25000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-6', tenantId: 't-real', staffId: 'u-sofia', staffName: 'Sofía Mendoza', customerName: 'Felipe Castro', customerPhone: '3124449900', customerEmail: null, serviceId: 's-real-1', serviceName: 'Fade de autor', ...slot('11:00', 30), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PAID, servicePriceCents: 32000_00, depositCents: 0, balanceDueCents: 0, extrasTotalCents: 0, tipCents: 4000_00, totalCents: 36000_00, freeRewardApplied: false, reviewToken: null },
    { id: 'a-7', tenantId: 't-real', staffId: 'u-sofia', staffName: 'Sofía Mendoza', customerName: 'Nicolás Vega', customerPhone: '3009876543', customerEmail: null, serviceId: 's-real-2', serviceName: 'Corte y perfilado', ...slot('16:00', 60), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 45000_00, depositCents: 0, balanceDueCents: 45000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 45000_00, freeRewardApplied: false, reviewToken: null },
  ];

  const blocks: StaffBlockDto[] = [
    { id: 'b-1', tenantId: 't-esquina', staffId: 'u-andres', ...slot('13:00', 60), reason: ScheduleBlockReason.LUNCH, notes: 'Almuerzo' },
  ];

  return { tenants, catalog, staff, appointments, blocks };
}
