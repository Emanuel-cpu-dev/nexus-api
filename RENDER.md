# Render — despliegue realizado

## Estado actual

| Dato | Valor |
|---|---|
| Repo | `https://github.com/Emanuel-cpu-dev/nexus-api` |
| Servicio | `nexus-api` (Web Service, Node, plan Free, Oregon) |
| Service ID | `srv-dc4b2p15efls73div91g` |
| URL pública | **`https://nexus-api-cdxi.onrender.com`** |
| Health check | `https://nexus-api-cdxi.onrender.com/api/health` → `{"ok":true,...}` |
| Start Command | `npm start` |
| Build Command | `npm install && npm run build:web` |
| Branch | `main` |

Variables de entorno configuradas en Render:

| Key | Value |
|---|---|
| `NODE_VERSION` | `22.14.0` |
| `PUBLIC_URL` | `https://nexus-api-cdxi.onrender.com` |
| `DATA_DIR` | `./data` |
| `BACKUP_KEY` | (secreto local, no se muestra) |
| `OWNER_USERNAME` | `emaggi22` |
| `REDIS_URL` | (opcional; ver abajo) |

## Redis para la pizarra (opcional)

La app funciona sin Redis usando memoria. Para que la pizarra de una llamada sobreviva a un reinicio del servicio y para que Socket.IO pueda sincronizar varias instancias:

1. En Render, **New → Key Value** (Redis-compatible).
2. Copiar la **Internal Redis URL** del servicio creado.
3. En el Web Service `nexus-api` → **Environment** → agregar `REDIS_URL` con esa URL (`rediss://...` si Render la entrega así).
4. Guardar y redeployar con **Manual Deploy → Deploy latest commit**.

La pizarra se guarda con vencimiento de 24 h y se borra cuando termina la llamada. Si `REDIS_URL` falta o el servidor no responde al arrancar, Heph sigue con el estado en memoria y el resto de la app no se ve afectado.

## Verificación funcional realizada

Contra la URL pública se probaron: registro de dos usuarios, solicitud y aceptación de amistad, conexión Socket.IO por HTTPS/WSS y mensaje directo entregado una sola vez a cada destinatario. Todo pasó.

## Actualizaciones sin reenviar el `.exe`

La interfaz React ya no vive dentro del `.exe`: Render la compila (`npm run build:web`) y la sirve en `https://nexus-api-cdxi.onrender.com/`. El `.exe` es solo una ventana Electron que abre esa URL y, si no hay conexión, usa una copia local de respaldo incluida en el archivo.

Consecuencia: para publicar una mejora o corrección alcanza con:

```powershell
cd C:\Nexus
git add .; git commit -m 'Descripcion del cambio'; git push
```

Render hace el deploy automático y todos ven la versión nueva al reiniciar Nexus. No hay que enviar otro `.exe`. Solo haría falta recompilarlo si cambiara la URL pública o si se modificara `electron/main.cjs`.

## Si algún día cambia la URL

1. En Render → tu servicio → copia la URL nueva.
2. Actualiza `PUBLIC_URL` en Render → **Save, rebuild, and deploy**.
3. En este equipo ejecuta:

```powershell
cd C:\Nexus
.\REBUILD-CON-URL.ps1 -Url 'https://NUEVA-URL.onrender.com'
```

4. Repite el push GitHub si cambiaste archivos:

```powershell
git add .; git commit -m 'Actualizar URL de Render'; git push
```

## Persistencia de cuentas entre deploys

Render Free no tiene disco persistente, pero Heph guarda la base fuera del servicio:

- La rama `data` del repo contiene `data/nexus.db` (base sin fotos ni videos, ~340 KB) y `data/media/<id>` (una foto o video por archivo).
- Al arrancar, `server/restore.js` descarga la base con cache-busting y validación de cabecera SQLite y, después, baja solo las fotos/videos que falten.
- Cada 30 minutos el script `scripts/auto-backup.mjs` consulta `GET /api/backup/meta` (una huella de pocos bytes). Si no cambió nada, no descarga nada; si cambió, baja la copia liviana y sube únicamente las fotos/videos nuevos.
- Por eso las cuentas, contraseñas, códigos de amigo, amistades, mensajes y fotos sobreviven a cada `git push`. No hay que crear usuarios nuevos.

### Ancho de banda (plan Free: 100 GB/mes, aviso a 50 GB)

Antes el respaldo bajaba 40 MB cada 2 minutos (≈27 GB/día) y agotaba el plan. Ahora:

- La base respaldada pesa ~340 KB (antes 41 MB) porque las fotos/videos se guardan aparte y se suben una sola vez.
- El respaldo corre cada 30 minutos y solo si la huella cambió: ~48 copias/día como máximo, ≈16 MB/día.
- Respuesta `304` en `GET /api/backup?ifChanged=<huella>` cuando no hay cambios.
- La descarga del APK se redirige a GitHub Releases (`APK_EXTERNAL_URL`), así Render no sirve los 5,7 MB.
- `compression()` comprime HTML, JS, CSS y JSON antes de contarlos en el panel.

Presupuesto estimado con uso normal: menos de 1 GB/mes de respaldos + lo que consuma la interfaz.

### Restaurar a mano

```powershell
cd C:\Nexus
$env:DATA_DIR='C:\ruta\a\los\datos'
$env:MEDIA_URL='https://raw.githubusercontent.com/Emanuel-cpu-dev/nexus-api/data/data/media'
node --input-type=module -e "import './server/restore.js'"
```

La URL quedó fija en `https://nexus-api-cdxi.onrender.com`. Los tokens de “Recordarme” están en la tabla `tokens` de esa base, así que la sesión también sobrevive al reinicio.

## Configuración solo para el dueño

El usuario `emaggi22` (variable `OWNER_USERNAME`) o la cuenta cuyo correo **verificado** sea `ema.maggio.mdm@gmail.com` (variable `OWNER_EMAIL`) ve los campos de URL del servidor y TURN (JSON) habilitados. Cualquier otro usuario ve ese bloque en gris, con `disabled`/`readOnly` y el botón “Solo el dueño puede guardar”. El estado `isOwner` viaja en `/api/bootstrap`.

Nadie puede escribir `email` ni `email_verified_at` desde la API: esos campos solo se completan después de validar un código enviado al buzón o un token firmado por Google. Por eso el correo del dueño no se puede usurpar cambiando el perfil.

## Ingreso de usuarios nuevos

Las cuentas nuevas entran con **Google** o con un **código de 6 números enviado al correo**. Las cuentas anteriores siguen usando usuario y contraseña. Para activarlo en Render, cargar estas variables en el dashboard (sin pegarlas en el chat):

- `GOOGLE_CLIENT_ID`: ID de cliente web de Google Cloud.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: SMTP gratuito (por ejemplo Outlook/Hotmail en `smtp.office365.com:587`).
- `OWNER_EMAIL`: `ema.maggio.mdm@gmail.com` (valor por defecto en el código).

`GET /api/auth/config` dice qué opciones están listas. El código vence en 10 minutos, permite 5 intentos y como máximo 3 envíos por correo cada 15 minutos.

## Descarga del APK

Render no sirve el APK: cada descarga son 5,7 MB de ancho de banda. `/Nexus.apk` y `/apk` redirigen a la última release de GitHub (`APK_EXTERNAL_URL`, por defecto `https://github.com/Emanuel-cpu-dev/nexus-api/releases/latest/download/Nexus.apk`). Para probar la copia local incluida en el repo, usar `/Nexus.apk?local=1`.

Release actual: `apk-1.38` con `Nexus.apk`. Para publicar otra versión:

```powershell
cd C:\Nexus
.\.tools\gh\bin\gh.exe release create apk-<versionCode> Nexus.apk --repo Emanuel-cpu-dev/nexus-api --title "Heph Android <versión>"
```

## Aviso

El plan Free se duerme tras inactividad: la primera petición puede tardar ~50 segundos. La persistencia depende de que la automatización de respaldo siga activa; si se detuviera, la última copia en la rama `data` sería la que se restaure.

## Cómo se creó (referencia)

GitHub CLI portátil en `C:\Nexus\.tools\gh.exe` (login por dispositivo con la sesión del usuario); repo creado en la web; `git push -u origin main`; Render → New → Web Service → repo `nexus-api` → Node → Free → variables → Deploy.
