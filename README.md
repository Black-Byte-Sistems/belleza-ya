# Trazzo (`belleza-ya` monorepo)

Plataforma SaaS multi-tenant (**Trazzo**, `trazzo.co`) para **barberías, estudios de uñas, estética y servicios por citas** creada bajo la organización **Black Byte Sistems** (`Black-Bite-Sistems`). La identidad comercial se centraliza en `packages/shared/src/brand.ts` y `VITE_BRAND_NAME`.

## Enlaces del Ecosistema

* **Repositorio:** https://github.com/Black-Byte-Sistems/belleza-ya
* **Portal Web (GitHub Pages):** https://black-byte-sistems.github.io/belleza-ya/
* **Tablero:** proyecto "Belleza-Ya — Kanban & Roadmap" de la organización (issues por fase).
* **Documentación Técnica:** [`docs/SPEC.md`](./docs/SPEC.md) · [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/SECURITY_HABEAS_DATA.md`](./docs/SECURITY_HABEAS_DATA.md) · [`docs/GIT_FLOW_AND_CI_CD.md`](./docs/GIT_FLOW_AND_CI_CD.md)

## Estructura del Monorepo

```text
belleza-ya/
├── .github/                  # Workflows CI/CD, GitHub Pages, CODEOWNERS y plantillas
├── apps/
│   ├── api/                  # Backend modular TypeScript (Clean Architecture + Anti-bots)
│   ├── web/                  # Frontend 1: Web Promocional pura de Trazzo (Walk-In + calculadoras recibo)
│   ├── barberia/             # Frontend 2: Portal y PWA operativa para Barberías (nogal/latón + nichos 3D dolly)
│   └── estetica/             # Frontend 3: Portal y PWA para Uñas, Cejas y Estética (travertino/borgoña + nichos dolly)
├── packages/
│   ├── shared/               # Enums y contratos compartidos (@belleza-ya/shared)
│   └── tenant-ui/            # Lógica de negocio y vistas parametrizadas por vertical (@belleza-ya/tenant-ui)
├── infra/
│   ├── docker-compose.yml    # PostgreSQL 16 + entorno local
│   └── db/migrations/        # Esquema SQL con tsrange, Kardex, RLS, verticales y JSONB
└── docs/                     # Especificación SDD, arquitectura, seguridad y flujo Git
```

## Arranque Rápido en Local

```powershell
copy .env.example .env
npm install
npm run lint
npm run typecheck
npm run test
npm run security:smoke
npm run build
```

Para levantar la API y el Frontend en desarrollo:

```powershell
npm run dev:api       # API multi-tenant en :4000
npm run dev:web       # Web promocional pura en :5173
npm run dev:barberia  # Portal Barberías en :5174
npm run dev:estetica  # Portal Uñas y Estética en :5175
```

La portada queda en `http://localhost:5173`. Para verla como en GitHub Pages (con la ruta `/belleza-ya/`):

```powershell
$env:VITE_BASE_PATH = "/belleza-ya/"; npm run build --workspace=@belleza-ya/web
npx --workspace=@belleza-ya/web vite preview --base /belleza-ya/
```

## Tres Frontends Independientes (`apps/web`, `apps/barberia`, `apps/estetica`)

* **Web Promocional (`apps/web`):** página comercial pura de **Trazzo** para mostrar el producto y captar interesados hacia WhatsApp, sin mezclar enlaces operativos de clientes o empleados. Incluye scroll suave (`lenis`), Hero Walk-In de puertas dobles en nogal y latón, hoja editorial `#F1EEE8`, tarjetas con paralaje y **3 calculadoras físicas** que imprimen recibos térmicos en tiempo real con el scroll.
* **Portal Barberías (`apps/barberia`):** frontend dedicado y PWA instalable con estética calle/nogal oscuro y latón (`/barbero`, `/<slug>`, `<slug>.trazzo.co`), **galería de nichos iluminados con cámara dolly** en el Paso 1 (`SpecialistNicheStage`), login privado (solo correo y contraseña en producción; accesos rápidos 1-clic jefe/equipo exclusivos de modo demo), **agenda con calendario mensual interactivo** (historial de días pasados, hoy y próximos turnos), control de *"Quién motila hoy"*, bloqueos de silla, fidelidad `5 + 1`, comisiones con descuento de Nequi personal, **control interno de insumos, equipos y recibos** (`0007_internal_operations.sql`, solo dueño) y personalización de marca (`JSONB`).
* **Portal Uñas, Cejas y Estética (`apps/estetica`):** frontend dedicado y PWA instalable con estética editorial refinada en travertino, champán y borgoña, **galería de arcos iluminados con cámara dolly** en el Paso 1, rutas limpias (`/<slug>`, `<slug>.trazzo.co`), turnos de duración extendida (`60–150 min`), **calendario mensual en agenda**, especialistas en turno, caja, **control de insumos internos, equipos y recibos** y personalización de marca/catálogo (`PATCH /api/v1/barber/settings`, `POST /api/v1/barber/catalog`).

## Enlaces Limpios Multi-Tenant, Apps Móviles y Escritorio (`.exe`)

1. **Un enlace único por negocio sin `#` (Subdominios + Rutas HTML5):** en vez de desplegar un micro-frontend por negocio, Vercel/Cloudflare resuelve wildcard DNS `*.tudominio.co` hacia los dos portales verticales y `vercel.json` reescribe rutas limpias (`https://barberia-el-rey.tudominio.co` o `https://dominio.co/barberia-el-rey`, `/resena/<token>`). Desde **Ajustes ➔ Marca**, el dueño copia su enlace directo de Instagram/WhatsApp en un clic.
2. **Detección inteligente por dispositivo (Android · iPhone · PC):** tanto la web comercial (`#apps`) como el panel interno detectan el sistema del usuario:
   * **Android:** abre **Google Play Store** usando `VITE_PLAY_STORE_URL` (o `VITE_PLAY_STORE_BARBERIA_URL` / `VITE_PLAY_STORE_ESTETICA_URL`) y ofrece instalación PWA directa sin esperar tienda. Empaquetado TWA oficial con `npx @bubblewrap/cli init --manifest https://<portal>/manifest.webmanifest && npx @bubblewrap/cli build` para subir el `.aab` a Google Play Console.
   * **iPhone / iPad (iOS):** guía paso a paso en Safari (*Compartir ➔ Agregar a pantalla de inicio*).
   * **PC / Windows:** recomienda instalar como **App de escritorio (PWA)** desde Chrome/Edge sin alertas de Windows Defender SmartScreen, o enlaza un instalador `.exe` de **Tauri** configurado en `VITE_WINDOWS_EXE_URL`. Para evitar la advertencia *"Windows protegió su PC"* al distribuir `.exe`, el binario debe firmarse con certificado **Authenticode Code Signing** (EV o Trusted Signing / Azure Signing) en el pipeline de lanzamiento.
3. **Variables `VITE_*` opcionales:** consulta `.env.example` (`VITE_SAAS_ROOT_DOMAIN`, `VITE_PLAY_STORE_URL`, `VITE_PLAY_STORE_BARBERIA_URL`, `VITE_PLAY_STORE_ESTETICA_URL`, `VITE_WINDOWS_EXE_URL`).

## Visión de Escalabilidad y Expansión Regional

1. **Multi-Vertical desde Dos Portales Verticales y Base Compartida:** la arquitectura multi-tenant (`tenant_id` + PostgreSQL RLS) aplica sin reescribir el núcleo a **barberías, estudios de maquillaje y uñas, spas, estudios de tatuajes y peluquerías caninas**. Cada comercio personaliza su logo, catálogo y una paleta curada sin duplicar frontends.
2. **Extensibilidad por Comercio sin Alterar el Esquema (`JSONB`):** para necesidades particulares de un negocio específico (campos adicionales de ficha técnica, alergias, reglas de agenda o branding), se emplean columnas `JSONB` en PostgreSQL sin romper ni imponer cambios rígidos a los demás inquilinos.
3. **Módulo de Logística y Domicilios ("Tipo Rappi"):** fase 2 orientada a servicios en casa (manicure, pedicure, maquillaje) y despacho de productos cosméticos o naturistas, conectada directamente con el Kardex de inventario y el cuadre de caja.
4. **Suscripciones y Respaldo de Cobros:** las membresías validan estado en servidor (`trial` ➔ `active` ➔ `past_due` ➔ `suspended`) bloqueando el panel operativo al vencer sin borrar datos; como Wompi y Nequi depositan directo al comercio, el dueño siempre conserva respaldo en su cuenta bancaria/Wompi incluso si su suscripción expiró.

* **Hero Walk-In y Hoja Editorial (`apps/web`):** recorrido cinematográfico guiado por scroll (`lenis`) que abre puertas dobles de nogal y latón hacia la silla con vapor (*"Tu silla está lista."*), seguido por la hoja editorial hueso (`#F1EEE8`) con barra de navegación reactiva (`.is-light`), momento interactivo **Afeita el desorden** (`DesordenInteractivo` + `useAfeitar`, con selector Barbería / Estética), grilla de 4 pilares con paralaje, 3 pasos **Cómo funciona**, 6 **Funciones y Beneficios** con **Tarjeta de Fidelidad 5+1 clicable** (`TarjetaFidelidadInteractiva`), flujo directo de **Pagos** (`Wompi`, `Nequi QR`, `Efectivo`), sección fija `"MIRA TUS NÚMEROS."` con 3 calculadoras imprimiendo recibos térmicos, **Planes dinámicos `Básico` / `Pro`** desde `@belleza-ya/shared`, instalador multiplataforma y acordeón de **Preguntas frecuentes**.
* **Selección Interactiva de Especialistas, Layout PC y Boutique de Productos (`@belleza-ya/tenant-ui`):** `SpecialistNicheStage` + `useNicheCamera` montan de 1 a 5+ especialistas activos sobre escenarios arquitectónicos reales con atmósfera viva (piedra basáltica + nogal acanalado + focos cálidos en Barbería; travertino + luz solar diagonal en Estética; haz reactivo al puntero, haces volumétricos y motas flotantes a 60 FPS), zoom dolly (`1.4s cubic-bezier(.55,0,.22,1)`), desenfoque de fondo y navegación por teclado (`ArrowLeft`, `ArrowRight`, `Escape`). En PC (`>=1024px`), los pasos 2–4 usan un layout ancho de 2 columnas (`max-w-6xl`) con el resumen vivo fijo `BookingSummarySidebar`; la boutique fotográfica `4:5` (`TenantProductStorefront`, con filtros por categoría y `imageUrl` en `0006_catalog_product_images.sql`) puede abrirse en cualquier paso mediante `ProductCatalogDrawer` sin perder el avance de la cita, y el dueño agrega fotos desde **Ajustes ➔ Catálogo** (`TenantCatalogSection`).
* **Estilos modulares y unidad fluida `--u`:** hoja de tokens en `apps/web/src/styles/landing/` (`Archivo` variable 125%, `Instrument Serif Italic`, `Inter`, `DM Mono`) adaptada a escritorio (`1440px`), tablet (`768px`) y móvil (`390px`), con fotografía propia almacenada en `apps/web/public/media/`.
* **Contenido de ejemplo:** las métricas, nombres de negocio y valores de los recibos son ilustrativos (el pie de página lo aclara).

### Formulario y WhatsApp

El formulario pide nombre, barbería y WhatsApp, exige la autorización de datos (Ley 1581 de 2012) y lleva el campo trampa `_hp_website`. Al enviarlo abre WhatsApp con el mensaje ya escrito hacia el número de `VITE_WHATSAPP_NUMERO`:

* **En local:** ponerlo en el `.env` de la raíz (indicativo y solo dígitos, por ejemplo `573001234567`).
* **En GitHub Pages:** crear la variable del repositorio `VITE_WHATSAPP_NUMERO` en *Settings > Secrets and variables > Actions > Variables*; `pages.yml` la toma al compilar.
* **Sin número:** el formulario funciona como muestra y lo dice al enviarlo: no manda nada a ningún lado.

### Pendiente

* Número de WhatsApp del negocio (variable `VITE_WHATSAPP_NUMERO`).
* Página de Política de Tratamiento de Datos Personales y canal ARCO (issue #8).
* Fotos reales para reemplazar el fondo generado del hero.

## Flujo de Ramas (Estricto)

`feat/*` / `fix/*` ➔ Pull Request a **`development`** ➔ **`qa`** ➔ **`main`** (producción).
Prohibido hacer commits o pushes directos a `main` o `qa`.

`development` está protegida: solo recibe cambios por Pull Request, con el chequeo "Lint, Typecheck, Tests & Build" en verde y la revisión del equipo dueño del código (`CODEOWNERS`). Detalle en [`docs/GIT_FLOW_AND_CI_CD.md`](./docs/GIT_FLOW_AND_CI_CD.md).
