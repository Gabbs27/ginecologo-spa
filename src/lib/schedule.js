/**
 * Horarios del consultorio: de los textos `schema` de site.js salen el horario
 * visible, el estado "abierto ahora" y las horas que se ofrecen al agendar.
 *
 * Las fechas son textos "AAAA-MM-DD" y las horas, minutos desde medianoche,
 * siempre en la zona horaria del consultorio: una paciente que agenda desde
 * Madrid ve los días y horas de Santo Domingo.
 */

const DAY_CODES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const DAY_MS = 86_400_000;

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** 570 → "09:30" */
export const toHHMM = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** "Mo-Fr 09:00-18:00" → { weekdays: [1,2,3,4,5], open: 540, close: 1080 } */
export function parseHours(spec) {
  const match = /^([A-Za-z,-]+)\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/.exec(spec.trim());
  const weekdays = match?.[1].split(",").flatMap((part) => {
    const [from, to = from] = part.split("-").map((code) => DAY_CODES.indexOf(code));
    if (from < 0 || to < 0) return [NaN];
    const length = ((to - from + 7) % 7) + 1;
    return Array.from({ length }, (_, i) => (from + i) % 7);
  });
  const open = match && toMinutes(match[2]);
  const close = match && toMinutes(match[3]);
  if (!match || weekdays.some(Number.isNaN) || open >= close) {
    throw new Error(
      `Horario no válido en site.js: "${spec}". Usa el formato "Mo-Fr 09:00-18:00".`,
    );
  }
  return { weekdays, open, close };
}

/** Fecha y hora actuales en la zona del consultorio. */
export function nowIn(timezone, instant = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

const asUTC = (date) => new Date(`${date}T00:00:00Z`);
export const weekdayOf = (date) => asUTC(date).getUTCDay();
export const addDays = (date, n) =>
  new Date(asUTC(date).getTime() + n * DAY_MS).toISOString().slice(0, 10);

/** Tramos abiertos de un día. `closedDates` acepta "AAAA-MM-DD" y "MM-DD" (cada año). */
function rangesOn(date, { hours, closedDates = [] }) {
  if (closedDates.includes(date) || closedDates.includes(date.slice(5))) return [];
  const weekday = weekdayOf(date);
  return hours
    .map((h) => parseHours(h.schema))
    .filter((h) => h.weekdays.includes(weekday))
    .sort((a, b) => a.open - b.open);
}

/** Próximos días con horas para agendar: [{ date, slots: ["09:00", …] }]. */
export function getOpenDays(now, schedule) {
  const { slotMinutes = 30, minNoticeHours = 0, daysAhead = 30 } = schedule;
  const earliest = now.minutes + minNoticeHours * 60;
  const days = [];
  for (let i = 0; i <= daysAhead; i++) {
    const date = addDays(now.date, i);
    const slots = [];
    for (const { open, close } of rangesOn(date, schedule)) {
      for (let t = open; t + slotMinutes <= close; t += slotMinutes) {
        if (i * 1440 + t >= earliest) slots.push(toHHMM(t));
      }
    }
    if (slots.length > 0) days.push({ date, slots });
  }
  return days;
}

/** Estado del consultorio: abierto hasta X, o cerrado hasta el día/hora Y. */
export function getStatus(now, schedule) {
  for (let i = 0; i <= 14; i++) {
    const date = addDays(now.date, i);
    for (const { open, close } of rangesOn(date, schedule)) {
      if (i === 0 && now.minutes >= close) continue;
      if (i === 0 && now.minutes >= open) return { open: true, until: toHHMM(close) };
      return { open: false, date, at: toHHMM(open), daysAway: i };
    }
  }
  return null;
}

/** "14:30" → "2:30 p. m."; con `short`, "2:30". */
export function formatTime(hhmm, { short = false } = {}) {
  const [h, m] = hhmm.split(":").map(Number);
  const clock = `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
  // Espacios duros: "p. m." nunca se parte entre dos líneas.
  return short ? clock : `${clock}\u00a0${h < 12 ? "a" : "p"}.\u00a0m.`;
}

/** Formatea una fecha "AAAA-MM-DD" en español con opciones de Intl. */
export const formatDate = (date, options = { weekday: "long", day: "numeric", month: "long" }) =>
  new Intl.DateTimeFormat("es-DO", { timeZone: "UTC", ...options }).format(asUTC(date));

/** "Mo-Fr 09:00-18:00" → "9:00 a. m. a 6:00 p. m." */
export function formatHours(spec) {
  const { open, close } = parseHours(spec);
  return `${formatTime(toHHMM(open))} a ${formatTime(toHHMM(close))}`;
}
