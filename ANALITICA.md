# Panel de métricas de Heph (para el titular)

URL: **https://nexus-api-cdxi.onrender.com/analytics.html**

Muestra: descargas de APK, dispositivos únicos, descargas por día, país/idioma, visitas a las páginas de descarga/empresas/escuelas/enterprise, clics en “apoyo USD 5”, cuentas nuevas, usuarios activos (hoy / 7 días / 30 días), mensajes e ingresos.

Desde la versión nueva también muestra **ancho de banda**: cuántos bytes salen por día, por semana y por mes, qué tipo de contenido los consume (APK, interfaz, archivos subidos, API) y qué rutas pesan más. Con eso el panel calcula qué plan de hosting conviene.

## Configuración (una vez)

Ya generé dos secretos y los guardé en tu `.env` local (`C:\Nexus\.env`):

- `ANALYTICS_KEY=…`
- `METRICS_SALT=…`

**No los compartas por chat.** Para que el panel funcione en Render:

1. Abrí https://dashboard.render.com → servicio `nexus-api`.
2. Entrá a **Environment**.
3. Agregá dos variables con **los mismos valores** que están en tu `.env` local:
   - `ANALYTICS_KEY`
   - `METRICS_SALT`
4. Guardá y esperá a que Render redespliegue.

Después abrí `/analytics.html`, pegá la clave en el campo y apretá **Actualizar**. La clave queda guardada solo en ese navegador (tu PC).

Si no cargás `ANALYTICS_KEY` en Render, el endpoint responde `401 No autorizado` y el panel no muestra nada. Es a propósito: las métricas no son públicas.

## Ancho de banda y elección de plan

El servidor mide el peso real de cada respuesta y lo agrupa por día, tipo de contenido y ruta (`bandwidth_daily` y `bandwidth_paths` en SQLite). El panel muestra:

- **Hoy / 7 días / 30 días / total medido**, promedio diario y proyección a 30 días.
- **Gráfico por día, por semana y por mes.**
- **Qué consume**: APK, interfaz web, páginas, archivos subidos, API.
- **Top de rutas** por consumo, siempre expresado en GB.
- **Comparador de planes**: GB incluidos, USD base y USD por GB extra, editables y guardados en el navegador. Por defecto arranca con Free (5 GB, se suspende al pasarse) y Pro (25 GB, USD 25, USD 0,15 por GB extra): verificalos contra el dashboard antes de contratar.

Qué **no** mide: videollamadas (WebRTC va directo entre dispositivos) ni Socket.IO (se engancha antes que Express). Sí mide APK, interfaz, archivos subidos y API, que es donde se va el grueso.

Si el número de Render es mucho más alto que el medido acá, el consumo no viene por HTTP: hay que mirar los logs de Render o el tráfico de Socket.IO.

## Qué significa cada dato

- **Descargas de APK**: eventos en `/Nexus.apk`. No se puede saber el nombre de la persona (no hay login para descargar), pero sí dispositivo único (hash de IP), país si hay cabecera `CF-IPCountry`, idioma y fecha.
- **Dispositivos únicos**: IP hasheada con `METRICS_SALT`. No guardamos la IP en texto plano.
- **Usuarios activos**: se calcula por ingresos (tokens creados) en las últimas 24 h, 7 días y 30 días. Es un buen indicador de DAU/WAU/MAU sin agregar campos nuevos a la base.
- **Clics en apoyo**: interés real en pagar USD 5. Si este número crece, es momento de poner el link de cobro.
- **País**: si ponés Cloudflare delante de Render, llega automáticamente la cabecera `CF-IPCountry`. Si no, se usa el idioma del navegador como aproximación.

## Cómo se cobra y cómo te contactan

Todos los botones de pago y contacto redirigen a tu WhatsApp (`https://wa.me/5493516990418`) con un mensaje preescrito según el caso: Apoyo a Heph, empresas, escuelas, Enterprise/desarrollo y contacto general. El visitante solo aprieta “Enviar”.

Editá `app/public/config-ventas.json` si querés cambiar los destinos:

```json
{
  "payPro5": "URL_DE_WHATSAPP_O_LINK_DE_COBRO",
  "payEmpresas": "URL_DE_WHATSAPP_O_LINK_DE_COBRO",
  "payEscuelas": "URL_DE_WHATSAPP_O_LINK_DE_COBRO",
  "payEnterprise": "URL_DE_WHATSAPP_O_LINK_DE_COBRO",
  "contactWhatsapp": "URL_DE_WHATSAPP_GENERAL",
  "playUrl": "LINK_DE_TU_APP_EN_PLAY",
  "apkUrl": "/Nexus.apk",
  "contactEmail": "ema.maggio.mdm@gmail.com"
}
```

Si un campo queda vacío, el botón abre un correo al titular. No hace falta tocar el código ni recompilar la APK. En el panel aparecen los clics en cada botón, incluido “Hablar conmigo por WhatsApp”.
