import test from "node:test";
import assert from "node:assert/strict";
import { buildMessage, whatsappUrl, resolveProvider, calendarLink, embedUrl, calcomPath, fetchAvailability, sendBooking } from "../src/lib/booking.js";
import { pendingItems } from "../src/lib/pending.js";
import { site } from "../src/config/site.js";

const reply = (status, body) => async (url, init) => {
  reply.last = { url, init };
  return { ok: status < 300, status, json: async () => { if (body === undefined) throw new Error("vacío"); return body; } };
};

test("el mensaje de WhatsApp lleva todos los datos y sobrevive al enlace", () => {
  const text = buildMessage({ greeting: "Hola.", service: "Control Prenatal", date: "2026-12-23", time: "14:30", name: " Ana & Eva #1 ", firstVisit: true });
  assert.match(text, /Motivo: Control Prenatal\nDía: miércoles,? 23 de diciembre\nHora preferida: 2:30 p\. m\.\nNombre: Ana & Eva #1\nPrimera visita: sí$/);
  const url = new URL(whatsappUrl("+1 (809) 555-0123", text));
  assert.equal(url.pathname, "/18095550123");
  assert.equal(url.searchParams.get("text"), text);
});

test("un proveedor a medio configurar vuelve a WhatsApp", () => {
  const services = [{ id: "a" }, { id: "b" }];
  assert.equal(resolveProvider({ booking: { provider: "webhook", webhook: { url: "" } }, services }), "whatsapp");
  assert.equal(resolveProvider({ booking: { provider: "webhook", webhook: { url: "https://x.test" } }, services }), "webhook");
  assert.equal(resolveProvider({ booking: { provider: "calcom", calcom: { link: "" } }, services }), "whatsapp");
  assert.equal(resolveProvider({ booking: { provider: "calcom", calcom: { link: "dr/cita" } }, services }), "calcom");
  assert.equal(resolveProvider({ booking: { provider: "calendly" }, services: [{ bookingLink: "https://calendly.com/a/b" }, {}] }), "whatsapp");
  assert.equal(resolveProvider({ booking: { provider: "otro" }, services }), "whatsapp");
});

test("cada servicio puede tener su propio calendario", () => {
  const booking = { provider: "calcom", calcom: { link: "dr/general" } };
  assert.equal(calendarLink(booking, { bookingLink: "dr/prenatal" }), "dr/prenatal");
  assert.equal(calendarLink(booking, {}), "dr/general");
  assert.equal(calcomPath("https://cal.com/dr/general/"), "dr/general");
});

test("embedUrl conserva los parámetros del enlace", () => {
  const url = new URL(embedUrl("calendly", "https://calendly.com/dr/cita?primary_color=c2275f", "dr.test"));
  assert.equal(url.searchParams.get("primary_color"), "c2275f");
  assert.equal(url.searchParams.get("embed_domain"), "dr.test");
  assert.equal(new URL(embedUrl("google", "https://calendar.google.com/calendar/appointments/schedules/X", "")).searchParams.get("gv"), "true");
});

test("fetchAvailability ordena y descarta días vacíos", async () => {
  const days = await fetchAvailability(
    { availabilityUrl: "https://x.test/libres?key=1", from: "2026-12-22", to: "2027-01-05", service: "colposcopia" },
    reply(200, { slots: { "2026-12-24": ["10:00", "09:00"], "2026-12-23": ["11:00"], "2026-12-26": [] } }),
  );
  assert.deepEqual(days, [{ date: "2026-12-23", slots: ["11:00"] }, { date: "2026-12-24", slots: ["09:00", "10:00"] }]);
  assert.equal(reply.last.url, "https://x.test/libres?key=1&from=2026-12-22&to=2027-01-05&service=colposcopia");
  await assert.rejects(fetchAvailability({ availabilityUrl: "https://x.test" }, reply(500)), /500/);
});

test("sendBooking distingue confirmada, solicitada, ocupada y error", async () => {
  const hook = { url: "https://x.test/citas" };
  assert.equal(await sendBooking(hook, { name: "Ana" }, reply(200, { confirmed: true })), "confirmed");
  assert.deepEqual(JSON.parse(reply.last.init.body), { type: "booking", name: "Ana" });
  assert.equal(await sendBooking(hook, {}, reply(202)), "requested");
  assert.equal(await sendBooking(hook, {}, reply(409)), "taken");
  await assert.rejects(sendBooking(hook, {}, reply(500)), /500/);
  await sendBooking({ ...hook, format: "text" }, {}, reply(200, {}));
  assert.deepEqual(reply.last.init.headers, {});
});

test("pendingItems avisa de los datos de ejemplo", () => {
  const demo = { ...site, contact: { ...site.contact, whatsapp: "18095550123" }, booking: { ...site.booking, provider: "calcom", calcom: { link: "" } } };
  const items = pendingItems(demo).join("\n");
  assert.match(items, /contact\.whatsapp/);
  assert.match(items, /booking\.provider/);
});
