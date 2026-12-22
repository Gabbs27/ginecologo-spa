/** robots.txt con la dirección real del sitio, sea vercel.app o dominio propio. */
export const GET = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap-index.xml", site).href}\n`);
