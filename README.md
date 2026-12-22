# Consultorio Médico — Template para ginecólogos y médicos

Landing page profesional para consultorios médicos, construida con [Astro](https://astro.build) y React. Pensada como **template**: todo el contenido se personaliza editando **un solo archivo**, sin tocar componentes.

Demo: https://gabbs27.github.io/ginecologo-spa

## ✨ Características

- **Agenda en la portada**: motivo, día y hora, nombre. Funciona hoy por WhatsApp y se conecta a Cal.com, Calendly, Google Calendar o un webhook cambiando una línea
- **WhatsApp con el mensaje escrito**: motivo, fecha, hora y nombre llegan ordenados a recepción
- **"Abierto ahora"** calculado con el horario real, en la hora del consultorio aunque la paciente esté en otro país
- **Barra inferior en móvil** con agendar, WhatsApp y llamar al alcance del pulgar
- **HTML estático**: SEO local, datos estructurados schema.org (`Physician`), Open Graph y sitemap
- **Privacidad**: nada de terceros se carga hasta que la paciente abre el calendario; la analítica nunca recibe motivo, nombre ni teléfono
- **Accesible**: teclado, lector de pantalla, contraste AA y `prefers-reduced-motion`

## 🚀 Empezar

```bash
npm install
npm run dev      # desarrollo en http://localhost:4321
npm test         # pruebas de horarios y citas
npm run build    # build en dist/ (avisa de los datos de ejemplo que falten)
npm run preview  # previsualizar el build
npm run deploy   # publicar en GitHub Pages
```

## 🩺 Personalizar para un consultorio

**Todo vive en [`src/config/site.js`](src/config/site.js).** Al hacer `npm run build`, la terminal lista lo que falta por completar.

1. **Contacto**: teléfono, WhatsApp en formato internacional sin `+` (ej. `18091234567`), correo, dirección y enlace de Google Maps.
2. **Doctor/a**: nombre, biografía y credenciales. Las marcadas `[DEMO]` no se publican.
3. **Foto**: vertical, en `public/` (p. ej. `public/doctor.jpg`), y `photo: "doctor.jpg"`.
4. **Horario**: solo el campo `schema` (`"Mo-Fr 09:00-18:00"`). De ahí salen el horario visible, "Abierto ahora", las horas para agendar y lo que lee Google. Para el almuerzo, dos líneas con los mismos días.
5. **Servicios, seguros (ARS), preguntas y redes**: las listas vacías no se muestran.
6. **SEO**: título, descripción e imagen para compartir (`public/og.png`, 1200×630).

Enlace directo a un servicio, útil para Instagram o códigos QR: `https://tu-sitio/?motivo=control-prenatal` (el `id` del servicio).

## 📅 Conectar las citas

Se elige en `booking.provider`. Si el proveedor elegido no tiene su enlace, el sitio usa WhatsApp y lo avisa al construir.

| `provider` | Qué ve la paciente | Disponibilidad real | Qué necesitas |
|---|---|---|---|
| `whatsapp` | Elige motivo, día y hora; se abre WhatsApp con el mensaje | No: propone una hora y el consultorio confirma | El número |
| `calcom` | Calendario de Cal.com dentro del panel | Sí | `calcom.link: "usuario/evento"` |
| `calendly` | Calendario de Calendly dentro del panel | Sí | `calendly.link: "https://calendly.com/usuario/evento"` |
| `google` | Agenda de citas de Google dentro del panel | Sí | `google.link`: el enlace público de tu agenda de citas |
| `webhook` | El panel propio del sitio | Sí, si das `availabilityUrl` | Una URL de Make, n8n, Zapier o tu sistema |

Con los tres calendarios externos, un servicio puede tener el suyo (otra duración, por ejemplo) con `bookingLink`.

### Webhook

El sitio envía un `POST` con este JSON:

```json
{
  "type": "booking",
  "service": { "id": "colposcopia", "title": "Colposcopía" },
  "date": "2026-12-23",
  "time": "15:30",
  "timezone": "America/Santo_Domingo",
  "durationMinutes": 30,
  "name": "Ana Pérez",
  "phone": "809 000 0000",
  "firstVisit": true
}
```

| Respuesta | Qué ve la paciente |
|---|---|
| `200` con `{"confirmed": true}` | "Tu cita está reservada" |
| Cualquier otro `2xx` | "Solicitud enviada", el consultorio confirma por teléfono |
| `409` | "Esa hora se acaba de ocupar", y elige otra |
| Error | Puede reintentar o enviarla por WhatsApp |

`availabilityUrl` (opcional) recibe `GET ?from=2026-12-22&to=2027-01-21&service=colposcopia` y devuelve las horas libres:

```json
{ "slots": { "2026-12-23": ["09:00", "09:30"], "2026-12-24": ["10:00"] } }
```

El servidor debe permitir CORS desde tu dominio. Con Zapier o Google Apps Script usa `format: "text"`: el cuerpo es el mismo JSON, sin la cabecera que esos servicios rechazan.

### Confirmaciones y recordatorios automáticos por WhatsApp

Requieren la API de WhatsApp Business, cuyo token es secreto y **no puede ir en este sitio**. Usa `provider: "webhook"` hacia Make, n8n o un servidor tuyo, y que ese paso guarde la cita y envíe el WhatsApp.

## 🔌 Otras conexiones

| Conexión | Campo | Vacío |
|---|---|---|
| Preguntas por correo ([Formspree](https://formspree.io) o similar) | `contact.formEndpoint` | Se envían por WhatsApp |
| Google Maps | `contact.mapsUrl` | No se muestra "Cómo llegar" |
| Plausible | `analytics.plausibleDomain` | Desactivada |
| Google Analytics 4 | `analytics.ga4Id` | Desactivada |
| Facebook, Instagram, LinkedIn | `social` | No se muestran |

Eventos que se miden: `cita_iniciada`, `cita_enviada`, `whatsapp` y `llamada`. No se incluye el píxel de Meta a propósito: en un sitio de salud revela a terceros qué consulta busca cada persona.

## 🎨 Diseño

El azul veteado es el **larimar**, piedra que solo existe en República Dominicana; el rosa es la **rosa de Bayahíbe**, la flor nacional, y se reserva para agendar. La paleta vive en [`src/styles/global.css`](src/styles/global.css) como variables (`--larimar`, `--sea`, `--bayahibe`…). La textura es [`src/assets/larimar.webp`](src/assets/larimar.webp). Tipografías auto-hospedadas: Ysabeau y Figtree.

## 📦 Despliegue

### GitHub Pages (configurado)

`npm run deploy` construye y publica `dist/` en la rama `gh-pages`. Si cambias de repositorio, actualiza `site` y `base` en [`astro.config.mjs`](astro.config.mjs).

### Dominio propio (recomendado para un consultorio real)

Un dominio propio (`drnombre.com`) da mucha más credibilidad y mejor SEO que `usuario.github.io`. Con dominio propio: configura el dominio en GitHub Pages, cambia `site` en `astro.config.mjs`, elimina la línea `base` y actualiza la URL del `Sitemap:` en `public/robots.txt`.

> Nota: mientras el sitio viva bajo `usuario.github.io/repo`, el `robots.txt` no tiene efecto (los buscadores solo leen el de la raíz del dominio). Envía el sitemap manualmente por [Google Search Console](https://search.google.com/search-console); con dominio propio el `robots.txt` sí funciona.

## 🗂 Estructura

```
src/
├── config/site.js          ← ⚙️ TODO el contenido y las conexiones
├── lib/
│   ├── schedule.js         ← Horarios, días libres, "Abierto ahora"
│   ├── booking.js          ← Proveedores de citas (añade otro aquí)
│   ├── track.js            ← Analítica sin datos de salud
│   └── pending.js          ← Aviso de datos de ejemplo al construir
├── components/
│   ├── Booking.jsx         ← Panel de citas (React)
│   ├── BookingCalendar.jsx ← Cal.com, Calendly y Google incrustados
│   ├── ContactForm.jsx     ← Preguntas por correo o WhatsApp (React)
│   ├── QuickActions.astro  ← Barra móvil y botón de WhatsApp
│   └── Header, Hero, Services, About, Faq, Contact, Footer…
├── layouts/Layout.astro    ← <head>: SEO, JSON-LD, analítica
└── styles/global.css       ← Sistema de diseño
tests/                      ← npm test
```

## 📝 Historia

La v1 de este proyecto era un SPA de Create React App. La v2 migró a Astro porque CRA fue descontinuado oficialmente y porque un sitio médico necesita HTML estático para SEO local: el contenido ahora es visible para buscadores y vistas previas de WhatsApp sin ejecutar JavaScript.
