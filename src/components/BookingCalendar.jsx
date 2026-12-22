import { useEffect, useRef, useState } from "react";
import { calcomPath, embedUrl } from "../lib/booking.js";
import { track } from "../lib/track.js";

/**
 * Calendario externo dentro del panel. No carga nada de terceros hasta que la
 * paciente lo pide: la portada sigue siendo rápida y sin rastreadores.
 */
export default function Calendar({ provider, link, autoload }) {
  const [loaded, setLoaded] = useState(autoload);
  if (!loaded) {
    return (
      <div className="details">
        <p>Elige aquí mismo entre los espacios libres del consultorio.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            track("cita_iniciada");
            setLoaded(true);
          }}
        >
          Ver días y horas libres
        </button>
      </div>
    );
  }
  return provider === "calcom" ? <CalCom link={link} /> : <Frame provider={provider} link={link} />;
}

function Frame({ provider, link }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin === "https://calendly.com" && e.data?.event === "calendly.event_scheduled") track("cita_enviada");
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return (
    <>
      {!ready && (
        <p className="hint" role="status">
          Cargando el calendario…
        </p>
      )}
      <iframe
        className="calendar"
        src={embedUrl(provider, link, location.hostname)}
        title="Calendario para elegir día y hora"
        onLoad={() => setReady(true)}
      />
    </>
  );
}

function CalCom({ link }) {
  const box = useRef(null);
  useEffect(() => {
    loadCalCom();
    const el = document.createElement("div");
    box.current.replaceChildren(el);
    window.Cal("inline", { elementOrSelector: el, calLink: calcomPath(link), config: { theme: "light" } });
  }, [link]);
  return <div className="calendar" ref={box} />;
}

/** Cargador oficial de Cal.com: encola las llamadas hasta que llega embed.js. */
function loadCalCom() {
  if (window.Cal) return;
  const cal = (...args) => {
    if (!cal.loaded) {
      cal.ns = {};
      cal.q = cal.q || [];
      cal.loaded = true;
      document.head.appendChild(document.createElement("script")).src = "https://app.cal.com/embed/embed.js";
    }
    cal.q.push(args);
  };
  window.Cal = cal;
  cal("init", { origin: "https://cal.com" });
  cal("on", { action: "bookingSuccessful", callback: () => track("cita_enviada") });
}
