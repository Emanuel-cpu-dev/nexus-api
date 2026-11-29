# Todas las formas de generar ingresos con Heph

Ordenadas por **qué tan automáticas son** y por cuándo conviene activarlas. La regla de oro: **primero usuarios, después cobro**. Pero casi todas se pueden dejar armadas hoy y activar cuando haya tráfico.

---

## A. Ingresos casi automáticos (se arman una vez y cobran solos)

| Forma | Cómo cobra | Cuándo activarla | Cuánto requiere |
|---|---|---|---|
| **Acceso Fundador USD 5** | Link de cobro externo (MercadoPago / Stripe / Ko-fi). Pago único. | Ya, desde la landing | Reemplazar `payPro5` en `app/public/config-ventas.json` |
| **Heph Pro (suscripción)** | Google Play Billing cobra y renueva solo. | Cuando esté en Play | Plan mensual/anual + verificación en servidor |
| **Anuncios por recompensa** | AdMob paga por cada video que el usuario elige ver. | Al llegar a ~1.000 usuarios activos | Consentimiento GDPR/CCPA + actualizar privacidad |
| **Donaciones / “Invitame un café”** | Links externos, sin facturación. | Ya | Botón en Ajustes y landing |
| **Enlaces de afiliados** | Comisión por ventas generadas desde Heph. | Cuando haya tráfico | Reglas claras y divulgación |

---

## B. Personas (consumer)

1. **Fundador USD 5** — acceso anticipado, insignia, soporte prioritario, nombre en la lista. Pago único, externo.
2. **Heph Pro mensual/anual** — sin anuncios, temas, avatar especial, más espacio, comunidades ilimitadas, llamadas largas, horóscopo extendido.
3. **Pro de por vida** — pago único mayor (USD 15–25) para quien no quiere suscripción.
4. **Regalos virtuales** — monedas para enviar detalles en historias y perfiles.
5. **Temas, stickers y emojis** — pack cosméticos de pago.
6. **Eventos de pago** — salas de cine, torneos o encuentros con entrada.
7. **Propina al creador de contenido** — dentro de comunidades.

---

## C. Empresas (B2B)

1. **Licencia por persona USD 5** — pago único de acceso Fundador para cada empleado.
2. **Heph Enterprise desde USD 49/mes** — plan tipo Meet: chat, videollamadas, comunidades privadas, perfil verificado, implementación asistida, facturación y soporte. Ya está la página `/enterprise`.
3. **Comunidades destacadas** — una empresa paga por aparecer arriba en el feed o en una categoría.
4. **Perfil verificado de empresa** — badge y catálogo de productos/servicios.
5. **Atención al cliente** — la empresa usa Heph como canal y paga por licencia o por volumen de mensajes.
6. **Bot / automatizaciones** — respuestas automáticas, encuestas, IT help desk.
7. **Integraciones** — conectar Heph a CRM, ERP o sistemas internos (proyecto aparte, facturado).
8. **White label** — licenciar el código con otra marca para una empresa. Vos seguís siendo dueño.
9. **Capacitación e implementación** — servicio pago de armado y entrenamiento.
10. **Click-to-chat** — anuncios propios o de la empresa que abren una charla en Heph.

---

## D. Escuelas e instituciones

1. **Licencia por docente USD 5** — pago único.
2. **Licencia institucional mensual** — para toda la escuela, con administradores.
3. **Aulas virtuales** — clases por video y grupos por curso.
4. **Comunicación con familias** — avisos, recordatorios y historias del curso.
5. **Eventos escolares** — entradas o donaciones para viajes y actividades.

---

## E. Publicidad (con cuidado)

1. **Video recompensado (recomendado)** — el usuario elige verlo a cambio de un beneficio.
2. **Banners** — se pueden poner en el feed, pero **no en el chat**: arruinan la experiencia.
3. **Sponsors de comunidades** — una marca paga por una comunidad o por un mes de visibilidad. Siempre marcado como “promocionado”.
4. **Newsletter patrocinado** — si se arma un resumen semanal de noticias/horóscopo.
5. **Anuncios click-to-Heph** — en tus propias redes, llevando tráfico a la landing.

---

## F. Servicios y ventas directas

1. **Desarrollo a medida** — funcionalidades pedidas por un cliente que paga.
2. **Consultoría / soporte dedicado** — hora o paquete mensual.
3. **Migración de comunidades** — traer grupos de WhatsApp u otras apps a Heph.
4. **Venta del proyecto** — opción extrema: vender Heph. Vos decidís si alguna vez.
5. **Merchandising** — remeras, tazas, etc., con la marca Heph.

---

## G. Lo que NO hay que hacer

- **Vender datos de usuarios.** Rompe tu política de privacidad y te puede sacar de Play.
- **Cobrar dentro de la app con MercadoPago/Stripe** si el beneficio se usa dentro de la app: Google exige Play Billing. Por eso el USD 5 de Fundador se presenta como acceso externo/sponsor, no como desbloqueo interno.
- **Poner anuncios en los chats personales.** Es lo que WhatsApp evita y por eso la gente confía.

---

## Orden recomendado para vos

1. **Ya:** landing con Fundador USD 5, Enterprise, escuelas, donaciones y métricas.
2. **Al tener ~1.000 activos:** AdMob recompensado.
3. **Al estar en Play:** Heph Pro con Play Billing.
4. **Cuando una empresa lo pida:** Enterprise y white label.
5. **Cuando haya volume:** sponsors y comunidades destacadas.

El panel `/analytics.html` te dice exactamente cuándo dar cada paso: descargas, cuentas nuevas, activos diarios/semanales/mensuales y clics en los botones de pago.
