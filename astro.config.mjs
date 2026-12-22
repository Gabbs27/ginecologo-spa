// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

// Dirección pública del sitio (canonical, Open Graph, sitemap y robots.txt).
// Vercel la da al construir y pasa sola al dominio propio cuando lo añades.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "dr-abreu-cornelio.vercel.app";

export default defineConfig({
  site: `https://${host}`,
  trailingSlash: "always",
  integrations: [react(), sitemap()],
});
