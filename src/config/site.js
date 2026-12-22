/**
 * ⚙️ CONFIGURACIÓN DEL SITIO: edita ESTE archivo para personalizar el template.
 *
 * Todo el contenido visible y todas las conexiones (citas, WhatsApp, formulario,
 * analítica, mapa, redes) viven aquí. Los componentes solo lo leen.
 *
 * Los valores marcados con [DEMO] son datos de ejemplo. `npm run build` avisa
 * en la terminal de los que falten por reemplazar.
 *
 * Este archivo se publica con el sitio: nunca pongas aquí contraseñas, tokens
 * ni claves privadas. Los enlaces y los ID públicos sí pueden ir.
 */

export const site = {
  // ── Identidad ────────────────────────────────────────────────────────────
  doctor: {
    name: "Dr. Pablo Francisco Abreu Cornelio",
    shortName: "Dr. Abreu Cornelio",
    specialty: "Ginecología, Obstetricia y Mastología",
    // Foto profesional, vertical (4:5) y de al menos 900 px de ancho. Coloca el
    // archivo en /public (p. ej. /public/doctor.jpg) y escribe aquí "doctor.jpg".
    // Vacío = la sección «Sobre mí» se muestra sin retrato.
    photo: "",
    // Texto alternativo de la foto. Vacío = "Retrato del {nombre}".
    photoAlt: "",
    intro:
      "Con más de 15 años de experiencia en el cuidado de la salud femenina, " +
      "me dedico a proporcionar atención médica integral y personalizada, " +
      "en un ambiente de confianza y respeto.",
    // Las que lleven [DEMO] NO se publican: un consultorio real no debe mostrar
    // títulos de ejemplo. Escribe las reales y quita la marca.
    credentials: [
      "Especialista en Ginecología y Obstetricia, Universidad Nacional [DEMO]",
      "Miembro de la Sociedad Dominicana de Ginecología y Obstetricia [DEMO]",
      "Certificado en Colposcopía y Laparoscopía",
    ],
  },

  // ── Portada ──────────────────────────────────────────────────────────────
  hero: {
    title: "Cuidado integral de la salud femenina",
    lede:
      "Atención personalizada y profesional en un ambiente de confianza, " +
      "en cada etapa de tu vida.",
  },

  // ── Títulos de sección ───────────────────────────────────────────────────
  sections: {
    booking: "Agenda tu cita",
    about: "Sobre mí",
    services: "Servicios",
    servicesTitle: "Atención especializada y cercana",
    faq: "Preguntas",
    faqTitle: "Antes de tu cita",
    contact: "Contacto",
    contactTitle: "Visítanos o escríbenos",
    formTitle: "¿Tienes una pregunta?",
  },

  // ── Contacto ─────────────────────────────────────────────────────────────
  contact: {
    // Teléfono visible (formato libre).
    phoneDisplay: "(809) 555-0123", // [DEMO]
    // Solo dígitos con código de país, para llamar con un toque.
    phoneE164: "18095550123", // [DEMO]
    // WhatsApp en formato internacional SIN "+" (requisito de wa.me).
    whatsapp: "18095550123", // [DEMO]
    // Saludo con el que empiezan los mensajes de WhatsApp.
    whatsappMessage: "Hola, me gustaría agendar una cita.",
    email: "consulta@ejemplo.com", // [DEMO]
    address: "Av. Principal 123, Santo Domingo", // [DEMO]
    // Enlace de Google Maps ("Compartir" → "Copiar enlace"). Vacío = no se muestra.
    mapsUrl: "",
    // Formulario de preguntas por correo (p. ej. https://formspree.io/f/XXXXXXXX).
    // Vacío = la pregunta se envía por WhatsApp.
    formEndpoint: "",
  },

  // ── Sistema de citas ─────────────────────────────────────────────────────
  // provider decide a dónde van las citas:
  //   "whatsapp"  la paciente elige motivo, día y hora, y se abre WhatsApp con
  //               el mensaje listo. Funciona solo con el número de arriba.
  //   "calcom"    calendario de Cal.com dentro de la página (disponibilidad real)
  //   "calendly"  calendario de Calendly dentro de la página
  //   "google"    agenda de citas de Google Calendar dentro de la página
  //   "webhook"   envía la cita a tu sistema, Make, n8n o Zapier
  // Pasos para conectar cada uno: README.md, "Conectar las citas".
  booking: {
    provider: "whatsapp",

    calcom: { link: "" }, //   "usuario/evento"
    calendly: { link: "" }, // "https://calendly.com/usuario/evento"
    google: { link: "" }, //   "https://calendar.google.com/calendar/appointments/schedules/…"
    webhook: {
      url: "", // recibe la cita por POST en JSON
      availabilityUrl: "", // opcional: devuelve las horas libres reales
      format: "json", // "text" para Zapier y Google Apps Script
    },

    // Horas que se ofrecen con "whatsapp" y "webhook". Salen de `hours`.
    slotMinutes: 30, // duración de cada cita
    minNoticeHours: 3, // antelación mínima
    daysAhead: 30, // hasta cuántos días adelante se puede pedir
    // Días sin consulta: "MM-DD" se repite cada año, "AAAA-MM-DD" es puntual.
    // Vienen los feriados dominicanos de fecha fija; añade vacaciones y los móviles.
    closedDates: ["01-01", "01-21", "02-27", "08-16", "09-24", "12-25"],
  },

  // ── Horario de atención ──────────────────────────────────────────────────
  // `schema`: días Mo Tu We Th Fr Sa Su y horas de 24 h. De aquí salen el horario
  // visible, el estado "Abierto ahora", las horas para agendar y lo que lee
  // Google. Para una pausa de almuerzo, usa dos líneas con los mismos días.
  timezone: "America/Santo_Domingo",
  hours: [
    { days: "Lunes a viernes", schema: "Mo-Fr 09:00-18:00" },
    { days: "Sábados", schema: "Sa 09:00-13:00" },
  ],

  // ── Servicios ────────────────────────────────────────────────────────────
  // `bookingLink` (opcional): calendario propio de ese servicio cuando usas
  // Cal.com, Calendly o Google. Sin él se usa el enlace general.
  services: [
    {
      id: "consulta-ginecologica",
      title: "Consulta Ginecológica",
      description:
        "Atención integral y seguimiento personalizado de la salud femenina en todas las etapas de la vida.",
    },
    {
      id: "control-prenatal",
      title: "Control Prenatal",
      description:
        "Acompañamiento y seguimiento completo durante todo el embarazo, para ti y tu bebé.",
    },
    {
      id: "consulta-mastologia",
      title: "Consulta de Mastología",
      description:
        "Evaluación y seguimiento de la salud de tus mamas, con orientación clara en cada paso.",
    },
    {
      id: "colposcopia",
      title: "Colposcopía",
      description:
        "Exámenes preventivos y diagnóstico temprano con equipos especializados.",
    },
    {
      id: "planificacion-familiar",
      title: "Planificación Familiar",
      description:
        "Asesoramiento profesional y confidencial en métodos anticonceptivos.",
    },
  ],

  // Seguros (ARS) que acepta el consultorio, p. ej. ["ARS Uno", "ARS Dos"].
  // Vacío = no se muestra nada.
  insurance: [],

  // ── Preguntas frecuentes ─────────────────────────────────────────────────
  // Revísalas con el doctor: hablan en su nombre. Lista vacía = sin sección.
  faq: [
    {
      question: "¿Cuándo queda confirmada mi cita?",
      answer:
        "La hora que eliges aquí es tu preferencia. Queda confirmada cuando el consultorio te responde.",
    },
    {
      question: "¿Cómo cambio o cancelo una cita?",
      answer:
        "Escríbenos por WhatsApp o llámanos, con tu nombre y la fecha de la cita.",
    },
    {
      question: "¿Qué datos necesito para agendar?",
      answer:
        "Tu nombre y un motivo general. Los detalles médicos se conversan en consulta, no por este sitio.",
    },
    {
      question: "¿Y si es una urgencia?",
      answer:
        "Este sitio no atiende urgencias. Si tienes un síntoma que te alarma, llama al 911 o ve a la emergencia más cercana.",
    },
  ],

  // ── Analítica ────────────────────────────────────────────────────────────
  // Mide citas iniciadas y enviadas, y toques en WhatsApp y teléfono. Nunca
  // envía motivo, nombre ni teléfono. Vacío = desactivada.
  analytics: {
    plausibleDomain: "", // "drabreu.com" (sin cookies)
    ga4Id: "", //           "G-XXXXXXXXXX" (se carga sin cookies ni publicidad)
  },

  // ── Redes sociales ───────────────────────────────────────────────────────
  // Deja en "" las que el consultorio no tenga: no se mostrarán.
  social: {
    facebook: "",
    instagram: "",
    linkedin: "",
  },

  // ── SEO ──────────────────────────────────────────────────────────────────
  seo: {
    title: "Dr. Pablo Francisco Abreu Cornelio: Ginecología, Obstetricia y Mastología",
    // Idealmente 160 caracteres o menos: Google trunca las más largas.
    description:
      "Consultorio del Dr. Pablo Francisco Abreu Cornelio: ginecología, obstetricia " +
      "y mastología. Control prenatal, colposcopía y planificación familiar.",
    // Especialidad para los datos estructurados de Google, en inglés.
    // Valores válidos: https://schema.org/MedicalSpecialty
    // (ej. "Gynecologic", "Pediatric", "Cardiovascular", "Dermatology", "PrimaryCare")
    // Mastología no tiene valor propio en esa lista; va en el título y la descripción.
    medicalSpecialty: ["Gynecologic", "Obstetric"],
    // Imagen para vistas previas al compartir (WhatsApp, redes). 1200×630 px,
    // colócala en /public y escribe aquí su nombre. Vacío = sin og:image.
    ogImage: "og.png",
    locale: "es_DO",
  },
};

/** Horario en el formato que usan las funciones de src/lib/schedule.js. */
export const schedule = { hours: site.hours, ...site.booking };

/** Enlace de WhatsApp con el saludo, sin cita elegida. */
export const whatsappLink = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(site.contact.whatsappMessage)}`;
