/**
 * Conexión con el sistema de citas. El componente Booking.jsx solo conoce estas
 * funciones, así que añadir otro proveedor empieza (y casi termina) aquí.
 */
import { formatDate, formatTime } from "./schedule.js";

const EMBED_PROVIDERS = ["calcom", "calendly", "google"];

/** Enlace del calendario externo para un servicio (o el general del consultorio). */
export function calendarLink(booking, service) {
  return service?.bookingLink || booking[booking.provider]?.link || "";
}

/**
 * Proveedor que se usa de verdad. Si el elegido está a medio configurar se
 * vuelve a WhatsApp: mejor una cita por mensaje que un calendario roto.
 */
export function resolveProvider({ booking, services = [] }) {
  const { provider } = booking;
  if (provider === "webhook" && booking.webhook?.url) return "webhook";
  if (EMBED_PROVIDERS.includes(provider)) {
    const ready = booking[provider]?.link || (services.length > 0 && services.every((s) => s.bookingLink));
    if (ready) return provider;
  }
  return "whatsapp";
}

export const isEmbed = (provider) => EMBED_PROVIDERS.includes(provider);

/** Mensaje de WhatsApp con la solicitud completa, fácil de leer en recepción. */
export function buildMessage({ greeting, service, date, time, name, firstVisit }) {
  return [
    greeting,
    "",
    `Motivo: ${service}`,
    `Día: ${formatDate(date)}`,
    `Hora preferida: ${formatTime(time)}`,
    `Nombre: ${name.trim()}`,
    `Primera visita: ${firstVisit ? "sí" : "no"}`,
  ]
    .join("\n")
    .replaceAll("\u00a0", " ");
}

export const whatsappUrl = (number, text) =>
  `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** URL para mostrar el calendario de Calendly o Google dentro de la página. */
export function embedUrl(provider, link, host) {
  const url = new URL(link);
  if (provider === "calendly") {
    url.searchParams.set("embed_type", "Inline");
    url.searchParams.set("embed_domain", host);
    url.searchParams.set("hide_gdpr_banner", "1");
  }
  if (provider === "google") url.searchParams.set("gv", "true");
  return url.href;
}

/** Acepta "usuario/evento" o la URL completa de Cal.com. */
export const calcomPath = (link) => link.replace(/^https?:\/\/[^/]+\//, "").replace(/\/$/, "");

/** Horas libres reales, si el webhook ofrece disponibilidad. */
export async function fetchAvailability({ availabilityUrl, from, to, service }, fetchFn = fetch) {
  const url = new URL(availabilityUrl);
  url.search = new URLSearchParams({ ...Object.fromEntries(url.searchParams), from, to, service });
  const response = await fetchFn(url.href, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { slots } = await response.json();
  return Object.entries(slots)
    .filter(([, times]) => times.length > 0)
    .map(([date, times]) => ({ date, slots: [...times].sort() }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Envía la cita al webhook. Devuelve "confirmed" (el sistema la dio por
 * reservada), "requested" (recibida, falta confirmar) o "taken" (hora ocupada).
 */
export async function sendBooking({ url, format = "json" }, data, fetchFn = fetch) {
  const response = await fetchFn(url, {
    method: "POST",
    // "text" evita la verificación CORS que Zapier y Google Apps Script no
    // responden; el cuerpo es el mismo JSON.
    headers: format === "text" ? {} : { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ type: "booking", ...data }),
  });
  if (response.status === 409) return "taken";
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json().catch(() => ({}));
  return result?.confirmed === true ? "confirmed" : "requested";
}
