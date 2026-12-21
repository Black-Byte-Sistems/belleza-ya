import { CatalogItemType } from '@belleza-ya/shared';

export const LOW_STOCK_THRESHOLD = 3;

export interface SeedCatalogSpec {
  readonly id: string;
  readonly tenantId: string;
  readonly itemType: CatalogItemType;
  readonly name: string;
  readonly durationMinutes: number | null;
  readonly costPriceCents: number;
  readonly salePriceCents: number;
  readonly stockQuantity: number;
  readonly imageUrl?: string | null | undefined;
}

const TENANT_ESQUINA_ID = '11111111-1111-4111-8111-111111111001';
const TENANT_CORTE_REAL_ID = '22222222-2222-4222-8222-222222222001';

export const SEED_CATALOG: readonly SeedCatalogSpec[] = [
  {
    id: '11111111-1111-4111-8111-111111114001',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.SERVICE,
    name: 'Corte clásico',
    durationMinutes: 30,
    costPriceCents: 0,
    salePriceCents: 25_000_00,
    stockQuantity: 0,
  },
  {
    id: '11111111-1111-4111-8111-111111114002',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.SERVICE,
    name: 'Corte y barba',
    durationMinutes: 45,
    costPriceCents: 0,
    salePriceCents: 35_000_00,
    stockQuantity: 0,
  },
  {
    id: '11111111-1111-4111-8111-111111114003',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.SERVICE,
    name: 'Barba',
    durationMinutes: 20,
    costPriceCents: 0,
    salePriceCents: 18_000_00,
    stockQuantity: 0,
  },
  {
    id: '11111111-1111-4111-8111-111111115004',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Perfume Oud Nocturno 100ml',
    durationMinutes: null,
    costPriceCents: 42_000_00,
    salePriceCents: 85_000_00,
    stockQuantity: 6,
    imageUrl: '/media/products/perfume-oud.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111115005',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Gorra Street Negra Bordada',
    durationMinutes: null,
    costPriceCents: 22_000_00,
    salePriceCents: 48_000_00,
    stockQuantity: 9,
    imageUrl: '/media/products/gorra-street.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111115006',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Crema aftershave fría',
    durationMinutes: null,
    costPriceCents: 12_000_00,
    salePriceCents: 26_000_00,
    stockQuantity: 5,
    imageUrl: '/media/products/crema-aftershave.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111115001',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Cera mate',
    durationMinutes: null,
    costPriceCents: 9_000_00,
    salePriceCents: 18_000_00,
    stockQuantity: 12,
    imageUrl: '/media/products/cera-mate.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111115002',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Aceite barba',
    durationMinutes: null,
    costPriceCents: 12_000_00,
    salePriceCents: 24_000_00,
    stockQuantity: 7,
    imageUrl: '/media/products/aceite-barba.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111115003',
    tenantId: TENANT_ESQUINA_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Pomada',
    durationMinutes: null,
    costPriceCents: 10_000_00,
    salePriceCents: 20_000_00,
    stockQuantity: 2,
    imageUrl: '/media/products/pomada-brillo.jpg',
  },
  {
    id: '22222222-2222-4222-8222-222222224001',
    tenantId: TENANT_CORTE_REAL_ID,
    itemType: CatalogItemType.SERVICE,
    name: 'Fade degradado',
    durationMinutes: 30,
    costPriceCents: 0,
    salePriceCents: 28_000_00,
    stockQuantity: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222224002',
    tenantId: TENANT_CORTE_REAL_ID,
    itemType: CatalogItemType.SERVICE,
    name: 'Corte ejecutivo',
    durationMinutes: 45,
    costPriceCents: 0,
    salePriceCents: 42_000_00,
    stockQuantity: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222224003',
    tenantId: TENANT_CORTE_REAL_ID,
    itemType: CatalogItemType.SERVICE,
    name: 'Perfilado de barba',
    durationMinutes: 20,
    costPriceCents: 0,
    salePriceCents: 20_000_00,
    stockQuantity: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222225001',
    tenantId: TENANT_CORTE_REAL_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Arcilla fijadora',
    durationMinutes: null,
    costPriceCents: 11_000_00,
    salePriceCents: 22_000_00,
    stockQuantity: 9,
  },
  {
    id: '22222222-2222-4222-8222-222222225002',
    tenantId: TENANT_CORTE_REAL_ID,
    itemType: CatalogItemType.PRODUCT,
    name: 'Tónico capilar',
    durationMinutes: null,
    costPriceCents: 13_000_00,
    salePriceCents: 26_000_00,
    stockQuantity: 3,
  },
];
