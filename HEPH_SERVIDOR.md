# Heph — arquitectura real, seguridad y plan de servidor

Documento de trabajo. 29/11/2026.

## Contexto y decisión de base

- El producto se llama **Heph** (antes Nexus).
- Los usuarios actuales son **amigos que testean**, no clientes reales. Por eso **se puede romper el stack** sin tener que conservar la URL vieja ni la APK 1.38.
- Render está suspendido por consumo de bandwidth (20.34 GB / 5 GB). No se cargó tarjeta. Vuelve solo el 1° de diciembre; mientras tanto no se toca Billing.
- Objetivo: dejar Heph al nivel de una app real (IG / Facebook / Meet): durable, segura, escalable y con videollamadas que funcionen detrás de cualquier red.

## 1. Cloudflare vs Firebase (aclaración)

### Cloudflare — SÍ, capa obligatoria

Poner el dominio de Heph detrás de Cloudflare da:

- DDoS mitigation y CDN en 340+ datacenters.
- **WAF** con Managed Ruleset gratis.
- **1 regla de rate limiting gratis** (ventana de 10 s) para `/api/auth/login` y `/api/auth/register`.
- **Turnstile** (CAPTCHA sin Google) en login/registro: cumple la regla de “sin Google”.
- **Cloudflare Access / Zero Trust** para proteger `/analytics.html` y el panel, en vez de apoyarse solo en `ANALYTICS_KEY`.
- **R2** (S3-compatible, sin costo de salida) para backups y archivos.
- TLSFull (strict) en el borde; Caddy o el origin cert en el servidor.

Hoy Render ya tiene Cloudflare enfrente, pero no es tu zona: no podés poner reglas propias. Con dominio propio sí.

### Firebase / Cloud Firestore — NO como núcleo

Firebase ofrece Auth, Firestore, Storage y FCM, pero:

- Firestore no reemplaza consultas complejas de SQLite/Postgres con la misma claridad.
- La seguridad depende de reglas que se ejecutan en el cliente; son difíciles de auditar y fácil de dejar un `allow read, write: if true`.
- Firebase Auth está pensado around email/teléfono; tu requisito es **solo usuario y contraseña**.
- No resuelve WebRTC/SFU: para “ Meet ” igual necesitás TURN + mediasoup/LiveKit.
- Nos ata fuertemente a Google.

Usos puntuales aceptables más adelante: **FCM para notificaciones push** en Android (cuando haya cuenta de Play) o **Firebase Storage** para archivos. Pero el núcleo (chat, amistad, badge, comunidades) sigue siendo propio.

## 2. Arquitectura objetivo

```
Usuario ──▶ Cloudflare (WAF, rate limit, Turnstile, TLS, CDN)
                │
                ▼
        Caddy / ALB ──▶ heph-api (Node + Express + Socket.IO)
                          ├── Postgres (durabilidad, multi-instancia)
                          ├── Redis (sesiones + socket.io adapter)
                          ├── R2 / S3 (imágenes, videos, backups)
                          ├── coturn (TURN para llamadas)
                          └── mediasoup (SFU, fase 2)
```

Cambios respecto del stack actual (ahora sí permitidos):

- **SQLite → Postgres**. SQLite es excelente para desarrollo, pero con múltiples instancias o restauración real queda corto.
- **Tokens en tabla → Redis + JWT rotatorio**, con expiración y revocación.
- **Archivos en BLOB de SQLite → R2/S3** con URLs firmadas y validación de bytes reales.
- **Socket.IO → Redis adapter** para poder escalar a varias instancias sin perder salas ni eventos.
- **STUN de Google → coturn propio** y, en fase 2, **mediasoup** como SFU.

### Scaffold de deploy preparado

Está en `deploy/` y **no fue ejecutado**. No modifica la app que hoy sirve Render:

- `deploy/docker-compose.yml` — api + Caddy + coturn + Postgres + Redis + volúmenes.
- `deploy/Dockerfile` — build multi-stage con Node 22 y el build de React.
- `deploy/Caddyfile` — dominio por variable `HEPH_DOMAIN` + security headers.
- `deploy/coturn.conf` — TURN con usuario/realm de ejemplo.
- `deploy/.env.example` — variables a completar.

Aclaración: el scaffold ya trae Postgres y Redis, pero **el código actual todavía lee SQLite**. Para usarlo hay que hacer el cambio de código de la fase 2.

## 3. Seguridad: lo que ya está bien y lo que hay que corregir

### Ya está bien

- `scryptSync` con salt por password (`server/db.js:298-312`).
- Queries preparadas con `db.prepare(...)` en casi todo el acceso a datos.
- React escapa HTML por defecto; no hay `dangerouslySetInnerHTML`.
- `publicUser()` no expone password ni tokens.
- Los archivos se guardaban en SQLite para sobrevivir deploys de Render (fue un parche correcto para Free).

### Gaps a corregir antes de llamar “real” a Heph

1. **CORS abierto**: `app.use(cors({ origin: '*' }))` en `server/index.js:53` y `cors: { origin: '*' }` en `server/socket.js:242`. Restringir a `https://heph...` y al origen del escritorio.
2. **Sin rate limit en login/registro**: `/api/auth/register` y `/api/auth/login` (`server/routes.js:142`, `:165`) no tienen límite; solo el envío de códigos tiene 429. Poner límite en Cloudflare **y** en Express.
3. **Tokens sin expiración ni revocación**: tabla `tokens` solo guarda `created_at` (`server/db.js:496-506`). Agregar `expires_at`, `revoked_at`, rotación al login y logout real.
4. **Política de contraseña débil**: mínimo 6 caracteres. Subir a 10+, con blocklist de contraseñas comunes.
5. **Uploads con MIME declarado**: `mimeForUpload()` (`server/routes.js:87-91`) confía en el `mimetype` o la extensión. Un `image/svg+xml` con script puede dar **XSS almacenado** porque se sirve desde el mismo origen (`server/index.js:72-79`).
6. **Path traversal potencial**: fallback `res.sendFile(join(uploadDir, req.params.filename))` (`server/index.js:80`). Usar `basename()` y allowlist.
7. **Sin security headers**: falta CSP, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`. Ponerlos en Caddy/Cloudflare.
8. **“Recordarme” guarda la contraseña en texto plano** en `localStorage` (`app/src/components/Auth.jsx:108-116`). Cambiar a un **refresh token HttpOnly + Secure** (o almacenamiento seguro del SO en Electron/Android). El usuario ve “Recordarme” igual, pero no se guarda la password.
9. **Sin backups probados**: hoy SQLite depende de la PC y de un filesystem efímero. Backup diario a R2 con restore test mensual.
10. **Panel analytics**: proteger con Cloudflare Access además de `ANALYTICS_KEY`.

## 4. Comportamientos que NO se rompen aunque cambie el stack

Son reglas de producto, no de infraestructura:

- `resolvedChat` intacto.
- Condición de chat en `Cine` intacta.
- `changeView('cine')` con `{type:'general'}` intacto.
- `joinCommunityRoom` en `routes.js` intacto.
- Un solo `dm:message` por destinatario.
- Badge = no leídos + MG/menciones + solicitudes de amistad recibidas. Las historias no cuentan.
- Registro/ingreso solo usuario y contraseña; sin Google, correo ni SMS.
- Versión visible solo en PC.
- Todo pago/contacto/desarrollo/integraciones/consultas → `https://wa.me/5493516990418`.
- “Apoyar Heph”, “Acceso anticipado”, “Licencia por persona”. Nunca “Fundador” ni “Insider”.
- `Nexus-Portable.exe` y `app/src/components/UpdateBanner.jsx` siguen protegidos: no commitear ni publicar.

## 5. Fases

### Fase 0 — ahora (hasta el 1°)

- No tocar Billing. Render vuelve solo.
- Freeze de features. No crear cuentas de prueba en producción.

### Fase 1 — Cloudflare y dominio

- Registrar dominio Heph y ponerlo detrás de Cloudflare (proxy, Full strict).
- WAF managed rules, 1 rate limit rule, Turnstile en login/registro, Access para `/analytics`.
- Definir si los archivos van a R2 bajo `media.heph...`.

### Fase 2 — backend real

- Migrar SQLite → Postgres con schema actual.
- Redis para sesiones y `@socket.io/redis-adapter`.
- Arreglar los 10 gaps de seguridad de la sección 3.
- Deploy en un servidor único primero (EC2 `t3.medium`/`m6i.large` o VPS dedicado), con Caddy y Docker Compose.
- Backups automáticos a R2.

### Fase 3 — clientes y corte de DNS

- Publicar **Heph 2.0**: APK firmada con el mismo keystore y `.exe` nuevo con la URL definitiva.
- Actualizar `electron/main.cjs`, `mobile/capacitor.config.json`, canonical/OG de las landings, `server/horoscope.js`, `config.js`, `version.js`, `ui-release.json` y `mobile-release.json`.
- Cambiar DNS y verificar health, UI version, app version, WSS y descargas.

### Fase 4 — video y escala

- coturn en el servidor (o TURN administrado).
- LiveKit SFU si hay más de 5 participantes o se nota consumo en móvil; mediasoup queda como plan B.
- Pizarra colaborativa: el canvas con trazos, colores, grosor, borrador, deshacer y limpiar ya funciona dentro de la llamada por Socket.IO en el código compartido por PC y Android, sin depender de compartir pantalla; falta publicarla en la APK firmada. En esta fase se moverá el estado a Redis y, si se adopta LiveKit, a data channels para salas grandes.
- ECS Fargate + ALB + Auto Scaling cuando los números lo justifiquen.

## 6. Costos orientativos

- Fase 1 — EC2 `m6i.large` en `sa-east-1` (USD 0.153/hora ≈ USD 112/mes) + EBS 100 GB + Cloudflare Free + R2 + Postgres/Redis en la misma instancia: **USD 115–130/mes**.
- Primer mes de lanzamiento (Fase 1 + dominio + Play Store + imprevistos): **≈ USD 162**.
- Fase 2 — API + LiveKit + RDS PostgreSQL + ElastiCache Redis + ALB: **USD 300–380/mes**.
- Fase 3 — Auto Scaling, RDS Multi-AZ, clúster LiveKit y observabilidad: **USD 550–800/mes**.
- Dominio: **USD 12–15/año**. Play Store: **USD 25 (una vez)**. Firma Windows opcional: **USD 150–300/año**.
- `us-east-1` baja la EC2 a USD 70/mes, pero aumenta la latencia desde Argentina.
- Cloudflare Free cubre WAF, DDoS, 1 rate limit y Turnstile. R2 cobra storage, no salida.

## 7. Lo que necesito del titular para ejecutar

1. Dominio y acceso a su DNS/Cloudflare (o que lo cree él y me pase los permisos).
2. Decisión de proveedor: AWS por etapas o VPS.
3. Acceso al servidor cuando se contrate.
4. Autorización explícita para cortar el repo de clientes y publicar la versión 2.0.

No se compra nada ni se ejecuta migración sin esos datos.
