import { useEffect, useMemo, useRef, useState } from "react";
import { site, schedule } from "../config/site.js";
import { addDays, formatDate, formatTime, getOpenDays, nowIn } from "../lib/schedule.js";
import {
  buildMessage,
  calendarLink,
  fetchAvailability,
  isEmbed,
  resolveProvider,
  sendBooking,
  whatsappUrl,
} from "../lib/booking.js";
import { track } from "../lib/track.js";
import Calendar from "./BookingCalendar.jsx";
import Icon from "./Icon.jsx";
import "./Booking.css";

const { booking, contact, services } = site;
const provider = resolveProvider(site);
const embedded = isEmbed(provider);
// Con un solo calendario externo para todo, el motivo se elige allí.
const asksService = !embedded || services.some((s) => s.bookingLink);
const FIRST_STEP = asksService ? "service" : "when";
const STEPS = [asksService && "service", "when", !embedded && "details"].filter(Boolean);
const DAYS_PER_PAGE = 5;

export default function Booking() {
  const [step, setStep] = useState(FIRST_STEP);
  const [serviceId, setServiceId] = useState(null);
  const [slot, setSlot] = useState(null); // { date, time }
  const [taken, setTaken] = useState([]); // horas que el sistema rechazó
  const [person, setPerson] = useState({ name: "", phone: "", firstVisit: false });
  const [status, setStatus] = useState("idle"); // idle | sending | error | whatsapp | requested | confirmed
  const panel = useRef(null);
  const moved = useRef(false);

  const service = services.find((s) => s.id === serviceId);
  const done = ["whatsapp", "requested", "confirmed"].includes(status);

  const goTo = (next) => {
    moved.current = true;
    setStatus("idle");
    setStep(next);
  };

  const pickService = (id) => {
    track("cita_iniciada");
    setServiceId(id);
    // Si las horas libres dependen del servicio, la elegida ya no vale.
    const keepsSlot = slot && !booking.webhook.availabilityUrl;
    if (!keepsSlot) setSlot(null);
    goTo(keepsSlot && !embedded ? "details" : "when");
  };

  // Los botones "Agendar" de cada servicio y los enlaces ?motivo=control-prenatal
  // abren el panel con el motivo ya elegido.
  useEffect(() => {
    if (!asksService) return;
    const known = (id) => services.some((s) => s.id === id);
    const fromUrl = new URLSearchParams(location.search).get("motivo");
    if (known(fromUrl)) {
      setServiceId(fromUrl);
      setStep("when");
    }
    const onClick = (e) => {
      const id = e.target.closest?.("[data-service]")?.dataset.service;
      if (!known(id)) return;
      track("cita_iniciada");
      setServiceId(id);
      setSlot(null);
      goTo("when");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Al cambiar de paso, el foco va a su título: el lector de pantalla lo
  // anuncia y el teclado sigue desde ahí. Nunca en la carga inicial.
  useEffect(() => {
    if (!moved.current) return;
    const title = panel.current?.querySelector("[data-focus]");
    if (!title) return;
    title.focus({ preventScroll: true });
    // En móvil el panel se acorta al avanzar y el título podría quedar arriba.
    const { top } = title.getBoundingClientRect();
    if (top < 100 || top > window.innerHeight * 0.7) panel.current.scrollIntoView();
  }, [step, done]);

  const message = () =>
    buildMessage({
      greeting: contact.whatsappMessage,
      service: service.title,
      ...slot,
      ...person,
    });

  const submit = async () => {
    if (provider === "whatsapp") {
      window.open(whatsappUrl(contact.whatsapp, message()), "_blank", "noopener");
      moved.current = true;
      setStatus("whatsapp");
      track("cita_enviada");
      return;
    }
    setStatus("sending");
    try {
      const result = await sendBooking(booking.webhook, {
        service: { id: service.id, title: service.title },
        ...slot,
        timezone: site.timezone,
        durationMinutes: booking.slotMinutes,
        name: person.name.trim(),
        phone: person.phone.trim(),
        firstVisit: person.firstVisit,
      });
      if (result === "taken") {
        setTaken((t) => [...t, `${slot.date} ${slot.time}`]);
        setSlot(null);
        goTo("when");
        return;
      }
      moved.current = true;
      setStatus(result);
      track("cita_enviada");
    } catch {
      setStatus("error");
    }
  };

  if (done) {
    return (
      <div className="booking" ref={panel}>
        <Done
          status={status}
          service={service}
          slot={slot}
          phone={person.phone}
          href={status === "whatsapp" ? whatsappUrl(contact.whatsapp, message()) : null}
          onEdit={() => goTo("when")}
        />
      </div>
    );
  }

  const titles = {
    service: "Motivo",
    when: embedded ? "Elige tu cita" : "Día y hora",
    details: "Tus datos",
  };
  const summaries = {
    service: service?.title,
    when: slot && `${formatDate(slot.date, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(slot.time)}`,
  };

  return (
    <div className="booking" ref={panel}>
      <h2>{site.sections.booking}</h2>
      <ol className="steps">
        {STEPS.map((id, i) => {
          const active = id === step;
          const filled = !active && Boolean(summaries[id]);
          return (
            <li key={id} className="step" data-state={active ? "active" : filled ? "done" : "todo"}>
              <div className="step-head">
                {STEPS.length > 1 && (
                  <span className="step-mark" aria-hidden="true">
                    {filled ? <Icon name="check" size={16} /> : i + 1}
                  </span>
                )}
                <h3 tabIndex={-1} data-focus={active ? "" : undefined} aria-current={active ? "step" : undefined}>
                  {titles[id]}
                </h3>
                {filled && (
                  <>
                    <span className="step-summary">{summaries[id]}</span>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => goTo(id)}
                      aria-label={`Cambiar ${titles[id].toLowerCase()}`}
                    >
                      Cambiar
                    </button>
                  </>
                )}
              </div>

              {active && (
                <div className={moved.current ? "step-body unfolds" : "step-body"}>
                  {id === "service" && <ServicePicker selected={serviceId} onPick={pickService} />}
                  {id === "when" &&
                    (embedded ? (
                      <Calendar
                        key={serviceId}
                        provider={provider}
                        link={calendarLink(booking, service)}
                        autoload={asksService}
                      />
                    ) : (
                      <SlotPicker
                        key={serviceId}
                        serviceId={serviceId}
                        slot={slot}
                        taken={taken}
                        onPick={(next) => {
                          setSlot(next);
                          goTo("details");
                        }}
                      />
                    ))}
                  {id === "details" && (
                    <Details
                      person={person}
                      onChange={setPerson}
                      status={status}
                      onSubmit={submit}
                      fallbackHref={status === "error" ? whatsappUrl(contact.whatsapp, message()) : null}
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ServicePicker({ selected, onPick }) {
  return (
    <ul className="options">
      {services.map((s) => (
        <li key={s.id}>
          <button type="button" aria-pressed={s.id === selected} onClick={() => onPick(s.id)}>
            {s.title}
            <Icon name="right" size={18} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function SlotPicker({ serviceId, slot, taken, onPick }) {
  const { availabilityUrl } = booking.webhook;
  const isLive = provider === "webhook" && Boolean(availabilityUrl);
  const today = useMemo(() => nowIn(site.timezone), []);
  const [days, setDays] = useState(() => (isLive ? null : getOpenDays(today, schedule)));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLive) return;
    let current = true;
    setFailed(false);
    fetchAvailability({
      availabilityUrl,
      from: today.date,
      to: addDays(today.date, booking.daysAhead),
      service: serviceId,
    }).then(
      (result) => current && setDays(result),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const open = (days ?? [])
    .map((d) => ({ ...d, slots: d.slots.filter((t) => !taken.includes(`${d.date} ${t}`)) }))
    .filter((d) => d.slots.length > 0);

  const [date, setDate] = useState(slot?.date ?? null);
  const selected = open.find((d) => d.date === date) ?? open[0];
  const [page, setPage] = useState(null);
  const pages = Math.ceil(open.length / DAYS_PER_PAGE);
  const shown = Math.min(page ?? Math.floor(Math.max(0, open.indexOf(selected)) / DAYS_PER_PAGE), Math.max(0, pages - 1));

  if (failed) {
    return (
      <div className="notice" role="alert">
        <p>No pudimos cargar las horas libres. Inténtalo de nuevo o escríbenos por WhatsApp.</p>
        <button type="button" className="btn btn-quiet" onClick={() => setAttempt((n) => n + 1)}>
          Volver a cargar
        </button>
      </div>
    );
  }
  if (!days) return <p className="hint" role="status">Buscando horas libres…</p>;
  if (!selected) {
    return <p className="notice">No quedan horas libres en los próximos {booking.daysAhead} días. Escríbenos por WhatsApp y te buscamos un espacio.</p>;
  }

  const visible = open.slice(shown * DAYS_PER_PAGE, (shown + 1) * DAYS_PER_PAGE);
  const months = [...new Set(visible.map((d) => formatDate(d.date, { month: "long" })))].join(" y ");
  const turnPage = (delta) => {
    setPage(shown + delta);
    setDate(open[(shown + delta) * DAYS_PER_PAGE].date);
  };
  const parts = [
    ["Mañana", selected.slots.filter((t) => t < "12:00")],
    ["Tarde", selected.slots.filter((t) => t >= "12:00")],
  ].filter(([, times]) => times.length > 0);

  return (
    <>
      {taken.length > 0 && (
        <p className="notice" role="alert">
          Esa hora se acaba de ocupar. Elige otra y seguimos.
        </p>
      )}
      <div className="days-head">
        <span aria-live="polite">{months}</span>
        <button type="button" onClick={() => turnPage(-1)} disabled={shown === 0} aria-label="Días anteriores">
          <Icon name="left" size={20} />
        </button>
        <button type="button" onClick={() => turnPage(1)} disabled={shown >= pages - 1} aria-label="Días siguientes">
          <Icon name="right" size={20} />
        </button>
      </div>
      <div className="days" role="group" aria-label="Día">
        {visible.map((d) => (
          <button
            key={d.date}
            type="button"
            aria-pressed={d === selected}
            onClick={() => setDate(d.date)}
          >
            <span>{d.date === today.date ? "hoy" : formatDate(d.date, { weekday: "short" }).replace(".", "")}</span>{" "}
            <strong>{Number(d.date.slice(8))}</strong>
            <span className="sr-only"> de {formatDate(d.date, { month: "long" })}</span>
          </button>
        ))}
      </div>
      {parts.map(([label, times]) => (
        <div key={label} className="times" role="group" aria-label={label}>
          <p aria-hidden="true">{label}</p>
          <div>
            {times.map((time) => (
              <button
                key={time}
                type="button"
                aria-label={formatTime(time)}
                aria-pressed={slot?.date === selected.date && slot.time === time}
                onClick={() => onPick({ date: selected.date, time })}
              >
                {formatTime(time, { short: true })}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function Details({ person, onChange, status, onSubmit, fallbackHref }) {
  const [errors, setErrors] = useState({});
  const asksPhone = provider === "webhook"; // por WhatsApp, el número ya llega solo
  const sending = status === "sending";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (e.target.elements._gotcha.value) return;
    const found = {};
    if (person.name.trim().length < 2) found.name = "Escribe tu nombre para pedir la cita.";
    if (asksPhone && person.phone.replace(/\D/g, "").length < 10) {
      found.phone = "Escribe el número completo, con código de área. Ejemplo: 809 000 0000.";
    }
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) e.target.elements[first].focus();
    else onSubmit();
  };

  const field = (name, label, props) => (
    <div className="field">
      <label htmlFor={`bk-${name}`}>{label}</label>
      <input
        id={`bk-${name}`}
        name={name}
        value={person[name]}
        onChange={(e) => onChange({ ...person, [name]: e.target.value })}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `bk-${name}-error` : undefined}
        required
        {...props}
      />
      {errors[name] && (
        <p className="field-error" id={`bk-${name}-error`}>
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form className="details" onSubmit={handleSubmit} noValidate>
      {field("name", "Nombre y apellido", { type: "text", autoComplete: "name" })}
      {asksPhone && field("phone", "Teléfono", { type: "tel", autoComplete: "tel", inputMode: "tel" })}
      <label className="check">
        <input
          type="checkbox"
          checked={person.firstVisit}
          onChange={(e) => onChange({ ...person, firstVisit: e.target.checked })}
        />
        Es mi primera visita
      </label>
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="gotcha" />

      <button type="submit" className="btn btn-primary" disabled={sending}>
        {provider === "whatsapp" && <Icon name="whatsapp" size={20} />}
        {provider === "whatsapp" ? "Enviar por WhatsApp" : sending ? "Enviando…" : "Pedir la cita"}
      </button>
      {fallbackHref && (
        <p className="notice" role="alert">
          La cita no se envió. Revisa tu conexión e inténtalo de nuevo, o{" "}
          <a href={fallbackHref} target="_blank" rel="noopener noreferrer">
            envíala por WhatsApp
          </a>
          .
        </p>
      )}
      {provider === "whatsapp" && (
        <p className="hint">Se abre WhatsApp con el mensaje escrito. El consultorio te confirma la hora por ahí.</p>
      )}
    </form>
  );
}

function Done({ status, service, slot, phone, href, onEdit }) {
  const copy = {
    whatsapp: ["Falta enviar el mensaje", "Tu solicitud ya está escrita en WhatsApp. Envíala y el consultorio te confirma la hora por ahí."],
    requested: ["Solicitud enviada", `El consultorio te confirma la hora al ${phone}.`],
    confirmed: ["Tu cita está reservada", "Si necesitas cambiarla, escríbenos por WhatsApp."],
  }[status];

  return (
    <div className="done" role="status">
      <h2 tabIndex={-1} data-focus="">
        {copy[0]}
      </h2>
      <p>{copy[1]}</p>
      <dl>
        <div>
          <dt>Motivo</dt>
          <dd>{service.title}</dd>
        </div>
        <div>
          <dt>Día</dt>
          <dd>{formatDate(slot.date)}</dd>
        </div>
        <div>
          <dt>{status === "confirmed" ? "Hora" : "Hora preferida"}</dt>
          <dd>{formatTime(slot.time)}</dd>
        </div>
      </dl>
      {href && (
        <>
          <a className="btn btn-primary" href={href} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={20} />
            Abrir WhatsApp otra vez
          </a>
          <button type="button" className="link-button" onClick={onEdit}>
            Cambiar día u hora
          </button>
        </>
      )}
    </div>
  );
}
