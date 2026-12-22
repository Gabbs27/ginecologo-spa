import { resolveProvider } from "./booking.js";

export const isDemo = (text) => text.includes("[DEMO]");

/** Lo que falta por completar en site.js antes de publicar un consultorio real. */
export function pendingItems(site) {
  const { contact, doctor, booking } = site;
  const items = [];
  if (/^1809555/.test(contact.whatsapp)) items.push("contact.whatsapp: es un número de ejemplo, las citas no llegarán a nadie");
  if (/^1809555/.test(contact.phoneE164)) items.push("contact.phoneE164 y phoneDisplay: son de ejemplo");
  if (contact.email.endsWith("@ejemplo.com")) items.push("contact.email: es de ejemplo");
  if (contact.address.startsWith("Av. Principal 123")) items.push("contact.address: es de ejemplo");
  if (!contact.mapsUrl) items.push("contact.mapsUrl: vacío, no se muestra «Cómo llegar»");
  if (!doctor.photo) items.push("doctor.photo: vacío, la sección «Sobre mí» sale sin retrato");
  const demo = doctor.credentials.filter(isDemo).length;
  if (demo > 0) items.push(`doctor.credentials: ${demo} marcadas [DEMO], no se publican hasta reemplazarlas`);
  if (resolveProvider(site) !== booking.provider) {
    items.push(`booking.provider: "${booking.provider}" no tiene su enlace configurado, se usa WhatsApp`);
  }
  return items;
}

/** Aviso en la terminal al construir el sitio. */
export function warnPending(site) {
  const items = pendingItems(site);
  if (items.length === 0) return;
  console.warn(["", "⚠️  Antes de publicar, completa en src/config/site.js:", ...items.map((i) => "   - " + i), ""].join("\n"));
}
