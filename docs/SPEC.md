# Especificación Funcional — Belleza-Ya (SDD)

## 1. Visión del Producto

Belleza-Ya digitaliza la operación diaria de **barberías, peluquerías y comercios de belleza** (grandes o pequeños) bajo un modelo **SaaS por membresía** (`Básico` y `Pro`, mensual o anual), y prepara la expansión hacia un **marketplace con domicilios tipo Rappi** para manicure, pedicure, cosmética y tiendas naturistas.

## 2. Fases de Entrega

### Fase 1 — MVP Comercios en Local + Membresías SaaS
1. **Roles Operativos del Negocio:**
   * **Dueño / Barbero Principal (`owner`):** administra la barbería, define porcentajes de comisión por servicio/producto, activa quiénes motilan cada día (`staff_daily_rosters`) y puede habilitarse a sí mismo (`can_accept_appointments = true`) para recibir citas y atender en silla.
   * **Encargado (`manager`):** miembro del equipo al que el dueño le da permiso para cubrirlo. Ve las citas de todos, cobra, cancela, bloquea horas y maneja turnos e insumos. No ve los ingresos del negocio, las comisiones de otros ni los gastos.
   * **Barberos Ayudantes (`staff`):** consultan su agenda del día, bloquean espacios manuales (walk-in o almuerzo), cobran citas agregando productos/propina y revisan sus comisiones.
   * **Cliente Final:** agenda desde el enlace propio (`#/b/<slug>`) sin crear cuenta, solo con nombre y celular de 10 dígitos.
2. **Agenda Dinámica sin Cruces:** cálculo de bloques libres según días y horario de atención del negocio y turno diario del especialista, sin horas pasadas, menos bloqueos manuales (`staff_blocks`) y citas activas (`tsrange` con `EXCLUDE USING gist` en PostgreSQL).
3. **Reserva Sin Fricción + Pagos:** enlace propio por negocio, pago en línea (**Wompi** opcional; webhook firmado pendiente), **Nequi con QR** (cuenta del negocio o personal del barbero, descontándose este último de su comisión) o efectivo en sitio. El cliente puede apartar productos con su cita y escribir al WhatsApp propio del negocio si el dueño lo configuró.
4. **Operación en Silla & Caja:** registro de walk-ins, venta de productos adicionales al cierre y cálculo automático de comisiones por barbero/producto, con la propina 100 % para el barbero.
5. **Kardex de Inventario & Snapshots:** tabla inmutable `inventory_movements` (`entry`, `sale`, `adjustment`, `reserve`, `release`) y congelación de `unit_sale_cents`, `unit_cost_cents` y `commission_bps_snapshot` en `invoice_items`.
6. **Tarjeta de Fidelidad 5 + 1:** acumulación por teléfono dentro de cada tenant; 5 servicios completados habilitan el 6.º corte gratis mediante `loyalty_transactions` y validación OTP/PIN o aplicación directa por el barbero en silla.
7. **Tres Portales Independientes & Personalización JSONB:** separación estricta entre la **Web Promocional** (`apps/web`, solo venta y captación) y dos portales operativos por vertical (`apps/barberia` y `apps/estetica`), con personalización de paleta, logo, frase corta y campos propios en `branding_json` + alta de servicios/precios por dueño (`PATCH /api/v1/barber/settings`, `POST /api/v1/barber/catalog`).
8. **Suscripciones SaaS y PWA Móvil:** gestión de planes (`plans` / `subscriptions`) e interfaces mobile-first instalables (PWA independiente por vertical / empaquetado Android APK o Tauri `.exe`).
9. **Agenda con Calendario Mensual & Control Interno del Local (Solo Dueño):**
   * **Panel en cuatro secciones:** Hoy, Caja, Equipo y Mi negocio para el dueño; Hoy, Mis comisiones, Equipo, Insumos y Mi perfil para el encargado; Hoy, Mis comisiones y Mi perfil para el equipo. "Hoy" abre con el siguiente cliente y el botón Cobrar; cancelar o marcar inasistencia pide confirmación. Los formularios solo aparecen al tocar Agregar o Editar.
   * **Calendario semanal con mes desplegable (`AgendaWeekStrip` + `AgendaCalendarView`):** tanto el dueño como cada barbero/estilista navegan por mes y día para revisar historial de días pasados, citas de hoy y próximas reservas (`GET /api/v1/barber/dashboard?scope=month`).
   * **Insumos internos consumibles (`tenant_supplies`):** control de stock con botones `−` y `+` y alertas de reposición para talco, cuchillas, aceite de máquinas, esponjas, cuelleros, ponchos (o acetona, guantes, limas y geles en estética), separados del catálogo público de venta.
   * **Equipos y mobiliario (`tenant_assets`):** registro de máquinas, trimmers, espejos LED, sillas hidráulicas, lámparas UV, tornos y esterilizadores con cantidad, ubicación, valor estimado y estado (`operational` / `maintenance` / `replace`).
   * **Recibos y gastos operativos (`tenant_expenses`):** control de energía/luz, agua, internet, arriendo y mantenimientos con fecha límite y cambio 1-clic a `paid` (se revierte al editar), protegido en API exclusivamente para rol `owner` (`403` para `staff`).

### Fase 2 — Marketplace & Domicilios ("Tipo Rappi")
1. Catálogo unificado de comercios (salones, manicure/pedicure a domicilio, distribuidoras de belleza y tiendas naturistas).
2. Gestión de cobertura geográfica, tarifas de envío y estados de domicilio (`requested` ➔ `assigned` ➔ `in_transit` ➔ `delivered`).
3. Liquidación transparente separando valor del servicio/producto, costo de domicilio y comisión de plataforma.

## 3. Portada Pública (`apps/web` — Trazzo)

Página comercial pura para dueños de barberías y estudios de uñas/estética.

1. **Hero Walk-In (`#inicio`):** puertas dobles de nogal y latón se abren con el scroll suave (`lenis`) revelando la silla con vapor y el cierre *"Tu silla está lista."*
2. **Momento interactivo (`#desorden`):** el visitante mantiene presionado el botón de latón y el filo barre chats, fiados y llamadas perdidas hasta descubrir la agenda organizada y la caja cuadrada (con selector Barbería / Estética).
3. **Secciones completas:** historia y demos (`#historia`, `#portales`), cómo funciona en 3 pasos (`#como-funciona`), 6 funciones con **Tarjeta de Fidelidad 5 + 1 interactiva** (5 visitas = 6.º corte/servicio gratis), flujo directo de pagos (`#pagos`), 3 calculadoras imprimiendo recibos térmicos (`#tarifas`), planes `Básico` y `Pro` leídos de `@belleza-ya/shared` (`#planes`), descarga multiplataforma (`#apps`) y 7 preguntas frecuentes en acordeón (`#preguntas`).
4. **Formulario (`#probar`):** nombre, negocio y WhatsApp con autorización Ley 1581 y honeypot `_hp_website`.
5. **Contenido ilustrativo:** el pie acredita a **Black Byte Sistems** y aclara que las pantallas y cifras de muestra son ilustrativas.
