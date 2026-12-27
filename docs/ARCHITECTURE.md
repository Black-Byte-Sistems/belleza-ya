# Arquitectura Técnica — Trazzo (`belleza-ya` monorepo)

## 1. Stack Base
* **Base de Datos:** PostgreSQL 16 (`btree_gist` + `tsrange` + Row-Level Security).
* **Backend (`apps/api`):** Node.js + TypeScript + Express bajo capas limpias (`config/`, `domain/`, `infrastructure/`, `interfaces/`).
* **Tres Frontends Desplegables (`apps/web`, `apps/barberia`, `apps/estetica`):**
  * `apps/web`: web promocional pura (landing comercial en GitHub Pages).
  * `apps/barberia`: portal y PWA para barberías (`vertical = 'barber'`).
  * `apps/estetica`: portal y PWA para estudios de uñas, cejas y belleza (`vertical = 'nails_beauty'`).
* **Contratos y Núcleo UI (`packages/shared`, `packages/tenant-ui`):** única fuente de verdad para Enums, DTOs, lógica de agenda/caja y componentes parametrizados por vertical y marca `JSONB` (migración `0004_verticals_branding_jsonb.sql`).

## 2. Decisiones Críticas de Ingeniería

### A. Aislamiento Multi-Tenant en Profundidad y Turnos Diarios
* Todas las tablas operativas contienen `tenant_id`.
* Además de la verificación estricta en el middleware JWT (`req.auth.tenantId`), las migraciones `0002_operations_kardex_security.sql` y `0003_daily_roster_blocks_and_rls.sql` activan **Row-Level Security (RLS)** en todas las tablas usando `current_setting('app.current_tenant_id', true)`.
* Los dueños (`owner`) cuentan con el campo `can_accept_appointments` para habilitarse como barberos activos dentro de `staff_daily_rosters` (quién motila cada fecha) y `staff_blocks` (bloqueos puntuales por walk-in o almuerzo con `EXCLUDE USING gist`).
* `apps/api` usa Ports & Adapters (`IBarberStore`): ejecuta `PostgresStore` cuando existe `DATABASE_URL` o `MemoryStore` aislado por tenant en desarrollo/CI sin servidor PostgreSQL externo.

### B. Prevención de Cruces de Horario (Race Conditions)
* Los bloques disponibles nunca se pre-almacenan; se calculan dinámicamente (`apps/api/src/domain/slots.ts`).
* Una hora solo se ofrece y se acepta si no ha pasado, si el negocio abre ese día y si cabe en el turno. Los días se leen de `open_days_label` con `parseOpenDays` (`packages/shared/src/open-days.ts`); si el texto no se entiende, no se cierra ningún día. Un turno guardado para una fecha (`staff_daily_rosters`) manda sobre el día cerrado.
* Reactivar una cita cancelada vuelve a revisar cruces con citas y bloqueos.
* Una reserva con Wompi sin pagar aparta la silla `ONLINE_PAYMENT_HOLD_MINUTES` (30) minutos. Al vencer pasa a `cancelled` en la siguiente consulta de horarios, reserva, bloqueo o panel; no requiere tarea programada.
* Las restricciones `EXCLUDE USING gist` sobre `appointments` y `staff_blocks` garantizan a nivel de motor de base de datos que dos clientes jamás reserven la misma hora para el mismo barbero ni sobre un bloqueo manual.

### C. Webhooks de Wompi e Idempotencia
* El frontend nunca confirma una cita pagada por su cuenta.
* **Pendiente:** el webhook firmado `POST /api/v1/webhooks/wompi` todavía no existe. Mientras tanto, el negocio confirma el pago desde la agenda con **Ya pagó · Confirmar**.
* `idempotency_keys` evita reservas duplicadas: el cliente reutiliza la misma llave al reintentar la misma reserva.

### C2. Demo y API Real
* La demo en el navegador (`previewStore`) solo responde cuando **no** hay `VITE_API_URL`. Con API configurada, un fallo de red se muestra como error y nunca se reemplaza por datos de muestra (`apiOrDemo` en `api-transport.ts`).

### C3. Liquidación del Barbero
* `neto = comisión de servicios + comisión de productos + propinas - Nequi personal recibido`. La propina es 100 % del barbero, y el Nequi personal la incluye.
* **Anticipo:** quien cobra confirma con `depositReceived` que la plata llegó. `applyDeposit` y `splitPayment` (`packages/shared/src/payments.ts`) suman el anticipo al medio por el que entró y el resto al medio del cobro. Se guarda en `invoices.deposit_cents` y `deposit_method` (`0010`).

### C3.1 Productos Apartados con la Reserva (`0009`)
* La reserva acepta hasta `MAX_PRODUCTS_PER_BOOKING` productos y `MAX_UNITS_PER_PRODUCT` unidades de cada uno. Se descuentan del inventario al reservar (`reserve`) y vuelven al cancelar, no asistir o vencer el pago en línea (`release`).
* `appointment_products` guarda el precio prometido. La lista enviada al cobrar es la final: lo que el cliente no lleva regresa al inventario.
* `lockStaffAgenda` (candado por especialista) impide que una reserva y un bloqueo tomen la misma hora. Los productos se bloquean con `FOR NO KEY UPDATE` en orden, y una transacción perdida por interbloqueo se reintenta hasta 3 veces.

### C3.2 Rol Encargado (`manager`)
* `permissions.ts` y `visibility.ts` (`packages/shared`) son la única fuente de permisos, para API y demo. El encargado maneja agenda, cobros, turnos, bloqueos e insumos; no recibe caja del negocio, comisiones ajenas, gastos, equipos ni ajustes.
* El servidor lee rol y estado de la cuenta en cada petición, así que quitar el permiso surte efecto de inmediato. Solo el dueño lo cambia: `PATCH /api/v1/barber/team/:id/role`.

### C4. Pruebas contra PostgreSQL
* `apps/api/tests/postgres-store.test.ts` aplica todas las migraciones en PGlite (PostgreSQL dentro de Node) y prueba reservas, caja y RLS sin Docker.

### D. Portada Pública (`apps/web`) y Galería Dolly de Especialistas (`@belleza-ya/tenant-ui`)
* **Identidad centralizada:** `packages/shared/src/brand.ts` (`DEFAULT_BRAND_NAME = 'Trazzo'`, `DEFAULT_BRAND_DOMAIN = 'trazzo.co'`) y `apps/web/src/config/brand.ts` leen `VITE_BRAND_NAME` y `VITE_SAAS_ROOT_DOMAIN` sin textos quemados.
* **Portada Walk-In (`apps/web`):** `src/pages/LandingPage.tsx`, `src/hooks/useLenisScroll.ts` (`lenis` con `lerp: 0.1` y pausa automática al abrir el menú), `src/components/{Navegacion,HeroWalkIn,PortalesSheet,DesordenInteractivo,ComoFuncionaSheet,FuncionesYBeneficios,FlujoPagos,PlanesSuscripcion,PreguntasFrecuentes,Formulario,Cierre,Pie}.tsx` y hojas modulares `src/styles/landing/` con unidad fluida `--u` (`100vw/1440` escritorio, `100vw/1000` tablet `<=1023px`, `100vw/420` móvil `<=767px`).
* **Galería arquitectónica de nichos con cámara dolly (`packages/tenant-ui`):** `useNicheCamera.ts` (`computeNicheCameraTransform`) + `SpecialistNicheStage.tsx` + `SpecialistDetailPanel.tsx` + `niche-stage.css` presentan al equipo activo en nichos iluminados (`variant="barber"` en nogal/piedra/latón y `variant="estetica"` en travertino/champán/borgoña) con zoom suave `1.4s cubic-bezier(.55,0,.22,1)`, desenfoque de fondo y navegación por flechas/teclado (`ArrowLeft`, `ArrowRight`, `Escape`).
* **Accesibilidad y rutas:** foco visible `:focus-visible`, áreas táctiles `>=44px`, respeto estricto de `prefers-reduced-motion`, carga de media propia bajo `public/media/` resuelta con `import.meta.env.BASE_URL` (`publicAsset` y `resolvePublicAssetUrl` / `stripAppBasePath` en `asset-url.ts`) y compatibilidad total con subdominios `*.trazzo.co` / `*.localhost` y subdirectorios de GitHub Pages (`/belleza-ya/`, `/belleza-ya/barberia/`, `/belleza-ya/estetica/`).
* **Panel Operativo, Calendario Mensual e Inventario Interno (`0007_internal_operations.sql`):**
  * `services/panel-nav.ts` define secciones y vistas por rol (`resolvePanelView` devuelve la agenda si el rol no tiene permiso) y `usePanelView` guarda la vista en el historial del navegador para que "atrás" funcione dentro del panel. `PanelNav` es barra inferior en celular y menú lateral desde 1024 px. La clase `.panel-surface` da al panel un fondo liso; la reserva conserva su fondo decorado.
  * `BarberAgendaList` + `AgendaWeekStrip` + `AgendaCalendarView` + `services/calendar-grid.ts` combinan grilla mensual y citas del día sobre `GET /api/v1/barber/dashboard?date=YYYY-MM-DD&scope=month`.
  * `packages/shared/src/internal-ops.ts`, `apps/api/src/domain/internal-ops.ts`, `apps/api/src/infrastructure/{memory,postgres}-internal-ops.ts` y `routes-internal-ops.ts` implementan CRUD completo (crear, editar `PATCH`, ajustar/marcar y quitar `DELETE` con confirmación segura en 2 toques vía `ConfirmDeleteButton`) aislado por RLS (`tenant_supplies`, `tenant_assets`, `tenant_expenses`) y catálogo editable/desactivable (`PATCH/DELETE /api/v1/barber/catalog/:id`, soft-delete `is_active = FALSE` para preservar facturas históricas), accesible al rol `owner`; el encargado solo maneja insumos.
  * `DemoRoleQuickAccess` y `DemoRoleSwitchButton` exponen accesos rápidos 1-clic (jefe/admin y barbero/estilista del equipo) estrictamente en modo `preview`, manteniendo el acceso de producción 100 % privado (correo y contraseña únicamente).
* **Blindaje Perimetral, WAF y Modo Mantenimiento Global:**
  * `apps/api/src/interfaces/http/{waf-middleware,security,http-helpers,turnstile,maintenance,error-middleware}.ts` y `domain/contact-security.ts` aplican 9 capas defensivas: WAF (15 escáneres, 12 rutas de sondeo, SQLi/XSS en query/JSON), cabeceras OWASP + HSTS en producción, CORS estricto sin fuga de `Access-Control-Allow-Origin`, rate limiters contextuales (`auth`, `booking`, `mutations`) con limpieza de buckets vencidos, filtro de correos desechables/typos, Turnstile configurable, `JWT_SECRET >= 32` en producción, manejo JSON limpio de errores y cortacircuitos global `503` (`/api/v1/maintenance/{status,toggle}` protegido por `X-Platform-Admin-Key`).
  * `packages/tenant-ui/src/{VerticalPortalApp,hooks/useMaintenanceGate,components/shared/MaintenanceScreen}.tsx` implementan **Hard Route Gating** (desmontan por completo rutas y paneles operativos ante `503 { maintenance: true }`). Los 3 frontends incluyen cabeceras OWASP/CSP en `vercel.json` y `public/.well-known/security.txt`. Evidencia reproducible vía `npm run security:smoke`.
* **Configuración:** Vite lee el `.env` de la raíz del monorepo (`envDir`) y solo expone `VITE_*` (`VITE_API_URL`, `VITE_WHATSAPP_NUMERO`, `VITE_PLAY_STORE_*`, `VITE_WINDOWS_EXE_URL`). Los planes y cobros comparten contratos desde `@belleza-ya/shared`.
