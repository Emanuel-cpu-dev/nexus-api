# Cómo subir Heph a Google Play Store

Estado: 28/11/2026. Versión actual vigente: **1.37 (APK v33)**.
La app ya funciona con el backend fijo `https://nexus-api-cdxi.onrender.com`.

---

## Resumen honesto

Hoy **no se puede subir la APK actual tal cual**. Hay tres bloqueos concretos de Google, todos solucionables:

| Bloqueo | Qué exige Google | Qué hay que hacer |
|---|---|---|
| Actualización propia | Prohíbe `REQUEST_INSTALL_PACKAGES` para autoupdate (política “unknown sources”) | Publicar una **variante Play** sin ese permiso y sin el cartel de descarga de APK. En Play actualiza Google Play, no Heph. |
| Nivel de Android | Desde el **31/08/2026**, nuevas apps y actualizaciones deben apuntar **API 36 (Android 16)** | Instalar SDK Platform 36 y subir `targetSdkVersion`/`compileSdkVersion` a 36 en `mobile/android/variables.gradle`. |
| Cuenta personal nueva | Cuentas creadas después del **13/11/2023**: **12 testers durante 14 días corridos** en prueba cerrada antes de pedir producción | Crear la prueba cerrada, invitar 12 testers y esperar 14 días sin cambiarlos. |

Nada de esto afecta la APK que ya se reparte por la web: la variante Play será un build separado y el canal actual sigue igual.

---

## Paso 1 — Cuenta de Google Play Console

1. Entrar a <https://play.google.com/console> con una cuenta Google propia del titular.
2. Pagar el registro único de **USD 25** (Registro de desarrollador).
3. Verificar identidad: datos personales, teléfono, correo y, si Google lo pide, documento.
4. Aceptar los términos del Programa de Desarrolladores.

> Usar la cuenta del titular (Emanuel Nicolás Maggio De Maggi). La cuenta es la dueña de la app en Play; nadie más debería tener acceso de administrador.

---

## Paso 2 — Preparar el build de Play

### 2.1 Subir a API 36

En `mobile/android/variables.gradle`:

```gradle
compileSdkVersion = 36
targetSdkVersion = 36
```

Instalar la plataforma 36 (Android SDK Manager) antes de compilar. `minSdkVersion = 23` se mantiene.

### 2.2 Variante sin autoupdate

La app actual se actualiza descargando una APK (`app/src/components/UpdateBanner.jsx`, `UpdateDownloadReceiver`, `REQUEST_INSTALL_PACKAGES`). Google lo rechaza.

Crear un *product flavor* `play` que:

- elimine `REQUEST_INSTALL_PACKAGES` del manifest (con `tools:node="remove"`);
- no muestre el cartel de actualización (la versión la controla Play);
- mantenga igual el resto: login con usuario/contraseña, notificaciones, llamadas, badges y chat.

Comando de compilación (una vez listo el flavor):

```powershell
$env:JAVA_HOME='C:\Users\emama\AppData\Local\Temp\opencode\jdk21\jdk-21.0.13.1+2'
$env:Path="$env:JAVA_HOME\bin;C:\Nexus\.node22;"+$env:Path
Set-Location 'C:\Nexus'
npm run build:web
Set-Location 'C:\Nexus\mobile'
npx cap sync android
Set-Location 'C:\Nexus\mobile\android'
.\gradlew.bat bundlePlayRelease
```

Salida: `mobile/android/app/build/outputs/bundle/playRelease/app-play-release.aab`.

Subir **AAB**, no APK: Google lo exige para apps nuevas y genera los APK optimizados por dispositivo.

### 2.3 Firmado

La llave está en `C:\Nexus\mobile\android\app\nexus.keystore` con su `keystore.properties`.
**No perder ni cambiar esa llave**: es la que conserva la identidad de la app.
En Play Console conviene activar **App Signing by Google** y usar esa llave como *upload key*; si Google genera otra llave de firma, los usuarios de la APK web no podrían “actualizar” desde Play de todas formas porque el paquete es distinto, pero la identidad del desarrollador se mantiene.

---

## Paso 3 — Datos que Google va a pedir en Console

### Ficha de la app

- **Nombre:** Heph ·conectados· (o “Heph” si se quiere más simple).
- **Categoría:** Social / Comunicación.
- **Descripción corta:** “Red social con chat, historias, horóscopo, noticias y llamadas de audio y video.”
- **Descripción completa:** contar las funciones, que el login es con usuario y contraseña, y que los datos se alojan en el servidor propio.
- **Ícono:** 512 × 512 px PNG, sin transparencia (usar el `heph.ico`/`nexus.ico` como base).
- **Gráfico de funciones:** 1024 × 500 px.
- **Capturas:** al menos 2 de celular (login, chat, historias, llamadas) en 1080 × 1920.
- **Clasificación de contenido:** cuestionario; marcar que no hay violencia, desnudos ni apuestas. El chat es generado por usuarios, por eso conviene declarar “contenido generado por usuarios” y tener un correo de contacto para reportes.
- **Precio:** gratis. **Anuncios:** no.
- **Público objetivo:** no está dirigido a menores de 13 años.

### Enlace de privacidad (obligatorio)

Ya está publicado y linkeado dentro de la app:

- URL pública: <https://nexus-api-cdxi.onrender.com/privacy.html>
- Archivo fuente: `app/public/privacy.html`
- También aparece como enlace en la pantalla de ingreso (“Al entrar aceptás la política de privacidad”).

Pegar esa misma URL en el campo **Política de privacidad** de Play Console.

### Declaración de seguridad de datos (borrador)

Ver `PLAY_STORE/DATA_SAFETY.md`. Resumen: se recopilan datos de cuenta, contenido del usuario, mensajes y ubicación aproximada opcional; se usan para el funcionamiento de la red social; no se venden; se transmiten cifrados al servidor propio.

### Permisos y servicios que hay que justificar

- **Cámara / micrófono:** fotos de perfil/historias y llamadas de audio y video.
- **Notificaciones:** mensajes, menciones, solicitudes y llamadas entrantes.
- **Ubicación aproximada y exacta:** función de ubicación de la app (evaluar quitar `ACCESS_FINE_LOCATION` si no es imprescindible; con approximate basta).
- **Servicio en primer plano (`FOREGROUND_SERVICE_SPECIAL_USE`):** mantener el socket para recibir mensajes y llamadas aunque la app esté minimizada. Hay que cargar la declaración en *App content → Foreground services* con el texto del manifiesto: “Mensajes y llamadas entrantes de Heph”.
- **`RECEIVE_BOOT_COMPLETED`:** reactivar los avisos después de reiniciar el celular.
- **`REQUEST_INSTALL_PACKAGES`: NO debe figurar en la variante Play.**

---

## Paso 4 — Prueba cerrada (obligatoria para cuentas nuevas)

1. En Play Console: *Testing → Closed testing → Create track*.
2. Subir el AAB de la versión `1.36` (o la que corresponda) con `versionCode` propio.
3. Crear una lista de correos con **al menos 12 testers** que tengan acceso continuo **14 días**.
4. Publicar el track y enviar el link de invitación a esos testers.
5. Pedir acceso a producción recién después de los 14 días: *Dashboard → Request production access*, respondiendo cómo se probó la app.

> Los testers deben estar invitados los 14 días completos; si se agrega uno nuevo, su cuenta individual empieza de cero.

---

## Paso 5 — Publicación

1. *Production → Create release* → subir el AAB firmado.
2. Completar “Novedades” con el texto de `mobile-release.json`.
3. *Review release → Start rollout to production*.
4. Google revisa (puede llevar desde unas horas hasta varios días). Si rechaza, el motivo llega al correo del desarrollador.
5. Después de aprobada, las actualizaciones se publican subiendo un AAB nuevo con `versionCode` mayor.

---

## Orden recomendado de trabajo

1. Crear la cuenta de Play Console y pagar el registro.
2. Instalar SDK 36 y subir `targetSdkVersion`.
3. Hacer el flavor `play` sin autoupdate y generar el AAB.
4. Publicar la política de privacidad (ya lista) y completar ficha + data safety.
5. Abrir prueba cerrada con 12 testers, esperar 14 días.
6. Pedir producción y publicar.

Cuando quieras que prepare el flavor `play` y el cambio a API 36, decilo y lo hago sin tocar la APK que se reparte hoy.
