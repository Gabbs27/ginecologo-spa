import test from "node:test";
import assert from "node:assert/strict";
import { parseHours, nowIn, getOpenDays, getStatus, formatTime, formatDate, formatHours } from "../src/lib/schedule.js";

const schedule = {
  hours: [{ schema: "Mo-Fr 09:00-18:00" }, { schema: "Sa 09:00-13:00" }],
  closedDates: ["12-25", "2026-12-28"],
  slotMinutes: 30,
  minNoticeHours: 3,
  daysAhead: 14,
};
const at = (date, hhmm) => ({ date, minutes: Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) });

test("parseHours entiende rangos, listas y rangos que cruzan el domingo", () => {
  assert.deepEqual(parseHours("Mo-Fr 09:00-18:00"), { weekdays: [1, 2, 3, 4, 5], open: 540, close: 1080 });
  assert.deepEqual(parseHours("Mo,We 08:30-12:00").weekdays, [1, 3]);
  assert.deepEqual(parseHours("Fr-Mo 09:00-10:00").weekdays, [5, 6, 0, 1]);
});

test("parseHours falla con un mensaje claro", () => {
  for (const bad of ["Lunes 9-5", "Mo-Xx 09:00-18:00", "Mo 18:00-09:00", ""]) {
    assert.throws(() => parseHours(bad), /Horario no válido/);
  }
});

test("nowIn usa la zona del consultorio, no la del visitante", () => {
  // 02:30 UTC del 23 = 22:30 del 22 en Santo Domingo.
  assert.deepEqual(nowIn("America/Santo_Domingo", new Date("2026-12-23T02:30:00Z")), { date: "2026-12-22", minutes: 1350 });
  assert.equal(nowIn("America/Santo_Domingo", new Date("2026-12-23T04:05:00Z")).minutes, 5);
});

test("getOpenDays respeta aviso mínimo, cierre, domingos y feriados", () => {
  const days = getOpenDays(at("2026-12-22", "10:10"), schedule);
  assert.equal(days[0].date, "2026-12-22");
  assert.equal(days[0].slots[0], "13:30");
  assert.equal(days[0].slots.at(-1), "17:30");
  const dates = days.map((d) => d.date);
  assert.ok(!dates.includes("2026-12-25"), "feriado anual");
  assert.ok(!dates.includes("2026-12-27"), "domingo");
  assert.ok(!dates.includes("2026-12-28"), "fecha puntual");
  assert.equal(days.find((d) => d.date === "2026-12-26").slots.at(-1), "12:30");
});

test("getOpenDays salta hoy si ya no quedan horas y aplica el aviso al día siguiente", () => {
  assert.equal(getOpenDays(at("2026-12-22", "16:00"), schedule)[0].date, "2026-12-23");
  const longNotice = getOpenDays(at("2026-12-22", "16:00"), { ...schedule, minNoticeHours: 24 });
  assert.equal(longNotice[0].slots[0], "16:00");
});

test("getOpenDays admite pausa de almuerzo con dos tramos", () => {
  const split = { ...schedule, hours: [{ schema: "Tu 14:00-16:00" }, { schema: "Tu 09:00-10:00" }] };
  assert.deepEqual(getOpenDays(at("2026-12-28", "08:00"), split)[0].slots, ["09:00", "09:30", "14:00", "14:30", "15:00", "15:30"]);
});

test("getStatus", () => {
  assert.deepEqual(getStatus(at("2026-12-22", "10:00"), schedule), { open: true, until: "18:00" });
  assert.deepEqual(getStatus(at("2026-12-22", "07:00"), schedule), { open: false, date: "2026-12-22", at: "09:00", daysAway: 0 });
  assert.deepEqual(getStatus(at("2026-12-24", "18:00"), schedule), { open: false, date: "2026-12-26", at: "09:00", daysAway: 2 });
  assert.equal(getStatus(at("2026-12-22", "10:00"), { hours: [] }), null);
});

test("formatos en español", () => {
  assert.equal(formatTime("09:30"), "9:30\u00a0a.\u00a0m.");
  assert.equal(formatTime("12:00"), "12:00\u00a0p.\u00a0m.");
  assert.equal(formatTime("17:30", { short: true }), "5:30");
  assert.match(formatDate("2026-12-23"), /^miércoles,? 23 de diciembre$/);
  assert.equal(formatHours("Sa 09:00-13:00").replaceAll("\u00a0", " "), "9:00 a. m. a 1:00 p. m.");
});
