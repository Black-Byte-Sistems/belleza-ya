# Seguridad, WAF, Mantenimiento Global y Cumplimiento Legal (Colombia)

## 1. Blindaje Perimetral de 9 Capas (API + Frontends)
* **WAF Perimetral (`apps/api/src/interfaces/http/waf-middleware.ts`):**
  * Bloquea 15 firmas de escáneres automatizados (`sqlmap`, `nikto`, `wpscan`, `masscan`, `nuclei`, `nmap`, `dirbuster`, `gobuster`, `feroxbuster`, `acunetix`, `nessus`, `hydra`, `zgrab`, `havij`, `arachni`) con `403 WAF_SCANNER_BLOCKED`.
  * Bloquea 12 rutas de sondeo y traversal (`/.env`, `/.git`, `/wp-login`, `/wp-admin`, `/wp-content`, `/xmlrpc.php`, `/phpmyadmin`, `/pma`, `/admin.php`, `/cgi-bin`, `/etc/passwd`, `/../`, `%2e%2e`) con `403 WAF_PROBE_BLOCKED`.
  * Exige cabecera `User-Agent` en mutaciones (`400 USER_AGENT_REQUIRED`) e inspecciona query strings y JSON bodies contra vectores SQLi, XSS y null-bytes (`400 UNSAFE_PAYLOAD`, omitiendo campos de contraseña).
* **Cabeceras OWASP (API + Vercel + RFC 9116):**
  * API (`security.ts`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Resource-Policy: same-site`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'` y `Strict-Transport-Security` (HSTS) en producción.
  * Frontends (`apps/{web,barberia,estetica}/vercel.json`): CSP estricto (sin `unsafe-inline` en scripts), HSTS `preload`, `X-Frame-Options: DENY`, `COOP`, `CORP` y exclusión de `/.well-known/`, `/assets/` y `/media/` en los rewrites SPA.
  * Divulgación responsable RFC 9116 en `public/.well-known/security.txt` de los tres frontends (pestaña Security del repositorio, mientras no haya dominio propio).
* **CORS Estricto (`http-helpers.ts`):** jamás emite `Access-Control-Allow-Origin` ante orígenes no autorizados (`OPTIONS` responde `403`). Solo admite la lista blanca explícita (`CORS_ORIGIN`), subdominios HTTPS controlados `*.trazzo.co` (`SAAS_ROOT_DOMAIN`) y `*.localhost` fuera de producción, con `Vary: Origin`.
* **Rate Limiting Contextual con Limpieza de Memoria (`security.ts`):** limitadores independientes con purga de buckets vencidos, `Retry-After` y cabeceras `X-RateLimit-*`:
  * **Auth (`RATE_LIMIT_AUTH_MAX`, defecto `10/min`):** protege `POST /api/v1/auth/login` contra fuerza bruta.
  * **Reservas (`RATE_LIMIT_BOOKING_MAX`, defecto `12/min`):** protege `POST /api/v1/tenants/:slug/appointments` contra *Denial of Inventory*.
  * **Mutaciones globales (`RATE_LIMIT_MAX_MUTATIONS`, defecto `20/min`).**
* **Honeypot (`_hp_website`) + Filtro Anti-Spam de Correos + Cloudflare Turnstile:**
  * Campo trampa `_hp_website` rechazado con `400 HONEYPOT_TRIGGERED` antes de tocar BD.
  * `domain/contact-security.ts` bloquea ~30 dominios temporales/desechables (`yopmail`, `mailinator`, `guerrillamail`, `tempmail`, etc.) y detecta typos comunes (`@gmail.con` ➔ `@gmail.com`) sin afectar dominios `.co` legítimos.
  * `turnstile.ts` valida tokens contra `challenges.cloudflare.com/turnstile/v0/siteverify` cuando `TURNSTILE_ENABLED=true` (fail-closed).
* **Fuerza JWT y Manejador Global de Errores (`env.ts`, `error-middleware.ts`):**
  * Exige `JWT_SECRET >= 32` caracteres en producción.
  * Traduce JSON malformado (`400 INVALID_JSON`), payloads excesivos (`413`), caídas PostgreSQL (`503 DB_UNAVAILABLE`), conflictos (`409`) y rutas inexistentes (`404 NOT_FOUND`) a JSON limpio sin exponer stack traces ni SQL.

## 2. Modo Mantenimiento Global (Kill-Switch Anti DOM-Bypass)
* **Backend (`maintenance.ts`):** cortacircuitos server-side activable en vivo mediante `POST /api/v1/maintenance/toggle` con header `X-Platform-Admin-Key` validado en tiempo constante (`timingSafeEqual` contra `PLATFORM_ADMIN_KEY`).
* **Exenciones estrechas:** solo `/api/health`, `/api/v1/maintenance/status`, `/api/v1/maintenance/toggle` y `/api/v1/auth/login` permanecen accesibles; toda ruta operativa (`/api/v1/tenants/*`, `/api/v1/barber/*`, etc.) responde `503 { maintenance: true, message, estimatedReturnAt }` con `Retry-After: 300` antes de tocar lógica o BD.
* **Hard Route Gating en Frontend (`VerticalPortalApp.tsx`, `useMaintenanceGate.ts`, `MaintenanceScreen.tsx`):** mientras verifica o cuando la pausa está activa, los portales **no montan** encabezados, agendas, paneles ni datos operativos bajo capas CSS; renderizan únicamente la vista de actualización avisando a comercios y clientes que sus citas y datos siguen intactos.

## 3. Auditoría Ejecutable (`npm run security:smoke`)
* `scripts/security-smoke.mjs` ejecuta pruebas HTTP reales contra las 9 capas (o contra `TARGET_API_URL` en staging/producción) y genera evidencia JSON en `docs/evidencias/security-report.json`.

## 4. Cumplimiento Legal — Ley 1581 de 2012 (Habeas Data) y Wompi
* Todo registro de cliente almacena prueba auditable de consentimiento en `consent_logs` (`policy_version`, `accepted_ip`, `accepted_at`).
* La consulta pública de sellos y la confirmación de reserva nunca devuelven el nombre ni el correo guardados de un celular: solo lo que escribió quien consulta.
* Reservar con un celular ya registrado no reemplaza el correo guardado, y las reseñas públicas muestran solo el primer nombre.
* La tabla `tenants` clasifica cada comercio en `formal_juridica`, `formal_natural` o `independiente` para conectar su cuenta Wompi verificada con respaldo KYC/SARLAFT sin subadquirencia irregular.
* El formulario público de `apps/web` exige consentimiento explícito y trampa `_hp_website`. La página dedicada de Política de Tratamiento de Datos y canal ARCO queda trazada en el issue #8.
