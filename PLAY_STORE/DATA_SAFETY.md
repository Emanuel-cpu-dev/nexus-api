# Borrador — Declaración de seguridad de datos (Google Play)

Copiar/adaptar en *Play Console → Política y programas → Seguridad de datos*.
Declarar solo lo que la app hace realmente.

## 1. Datos recopilados

| Dato | ¿Se recopila? | Se usa para | ¿Se comparte con terceros? |
|---|---|---|---|
| Nombre, usuario y contraseña (hash) | Sí | Crear cuenta e iniciar sesión | No |
| Correo electrónico | Solo si se usa para contacto/recuperación fuera de la app | Contacto | No |
| Foto de perfil y nombre visible | Sí | Mostrar el perfil a otros usuarios | No |
| Publicaciones, historias, reacciones y comentarios | Sí | Funciones de la red social | No |
| Mensajes privados y de comunidad | Sí | Chat y avisos | No |
| Lista de amigos y solicitudes | Sí | Amistades | No |
| Ubicación aproximada / exacta | Sí, solo si el usuario usa esa función | Mostrar ubicación en la app | No |
| Datos de llamadas (inicio, fin, participantes) | Sí | Mostrar el historial y avisar llamadas entrantes | No |
| Identificadores de dispositivo / sesión | Sí, mínimos | Mantener la sesión y las notificaciones | No |

## 2. Finalidad

Todos los datos se usan para el funcionamiento de Heph: cuentas, chat, historias, noticias, horóscopo, llamadas y notificaciones. No se usan para publicidad, ni se venden.

## 3. Cifrado en tránsito

Sí: las comunicaciones con el backend se hacen por HTTPS y Socket.IO sobre el mismo servidor (`https://nexus-api-cdxi.onrender.com`).

## 4. Eliminación

El usuario puede pedir la bajada de su cuenta y datos escribiendo a `ema.maggio.mdm@gmail.com`. Cerrar sesión borra las credenciales guardadas en el dispositivo.

## 5. Terceros

No hay SDK de publicidad ni analytics de terceros. Se consultan servicios externos de noticias y horóscopo solo para traer ese contenido; no reciben credenciales.

## 6. Respuestas cortas para el formulario

- **¿La app recopila datos?** Sí.
- **Tipos:** Información personal (nombre, usuario), contenido del usuario, mensajes, ubicación, datos de contacto (solo el correo de titular).
- **¿Se comparten con terceros?** No.
- **¿Se usan para publicidad?** No.
- **¿Cifrado en tránsito?** Sí.
- **¿Los usuarios pueden pedir eliminación?** Sí, por correo.
- **Política de privacidad:** https://nexus-api-cdxi.onrender.com/privacy.html
