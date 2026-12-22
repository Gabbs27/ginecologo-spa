/**
 * Mide acciones, nunca datos de salud: los eventos no llevan motivo, nombre ni
 * teléfono. Sin analítica configurada en site.js no hace nada.
 */
export function track(event) {
  if (typeof window === "undefined") return;
  window.plausible?.(event);
  window.gtag?.("event", event);
}
