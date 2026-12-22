import { useEffect, useState } from "react";
import { site } from "../config/site.js";
import { whatsappUrl } from "../lib/booking.js";
import Icon from "./Icon.jsx";

const { contact } = site;
const byEmail = Boolean(contact.formEndpoint);
const INITIAL = { name: "", email: "", message: "" };

/**
 * Preguntas generales. Con `formEndpoint` llegan por correo (Formspree o
 * similar); sin él, salen por WhatsApp. Nunca es un callejón sin salida.
 */
export default function ContactForm() {
  const [data, setData] = useState(INITIAL);
  const [status, setStatus] = useState("idle"); // idle | sending | success | error
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (e.target.elements._gotcha.value) return;

    if (!byEmail) {
      const text = `Hola, soy ${data.name.trim()}. ${data.message.trim()}`;
      window.open(whatsappUrl(contact.whatsapp, text), "_blank", "noopener");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch(contact.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setData(INITIAL);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  const bind = (name) => ({
    id: `cf-${name}`,
    name,
    value: data[name],
    onChange: (e) => setData({ ...data, [name]: e.target.value }),
    required: true,
  });

  return (
    // Si se envía antes de que cargue React: por correo llega igualmente (POST);
    // por WhatsApp el botón espera. Nunca GET, que pondría los datos en la URL.
    <form
      className="contact-form"
      onSubmit={handleSubmit}
      action={byEmail ? contact.formEndpoint : undefined}
      method="POST"
    >
      <div className="field">
        <label htmlFor="cf-name">Nombre</label>
        <input type="text" autoComplete="name" {...bind("name")} />
      </div>
      {byEmail && (
        <div className="field">
          <label htmlFor="cf-email">Correo electrónico</label>
          <input type="email" autoComplete="email" {...bind("email")} />
        </div>
      )}
      <div className="field">
        <label htmlFor="cf-message">Tu pregunta</label>
        <textarea rows="4" aria-describedby="cf-hint" {...bind("message")} />
        <p className="hint" id="cf-hint">
          Por tu privacidad, no incluyas detalles médicos: eso se conversa en consulta.
        </p>
      </div>
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="gotcha" />

      <button type="submit" className="btn btn-quiet" disabled={status === "sending" || (!byEmail && !ready)}>
        {!byEmail && <Icon name="whatsapp" size={20} />}
        {!byEmail ? "Enviar por WhatsApp" : status === "sending" ? "Enviando…" : "Enviar pregunta"}
      </button>

      <p role="status">
        {status === "success" && "Pregunta enviada. Te respondemos a tu correo."}
        {status === "error" && "La pregunta no se envió. Inténtalo de nuevo o escríbenos por WhatsApp."}
      </p>
    </form>
  );
}
