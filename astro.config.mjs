import { readFile, writeFile } from "node:fs/promises";
import { defineConfig } from "astro/config";

// Cloudflare Pages da la direccion de cada publicacion (abc123.nombre.pages.dev): sin la primera parte es la oficial.
// En las pruebas de cada rama no se pone, para que no compitan con la buena.
if (process.env.CF_PAGES_BRANCH === "main") process.env.SITIO ??= process.env.CF_PAGES_URL?.replace(/^https:\/\/[^.]+\./, "https://");

// Las protecciones se escriben una sola vez, en protecciones.json. Cloudflare las lee de un archivo _headers.
const protecciones = {
  name: "protecciones",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const { headers } = JSON.parse(await readFile(new URL("./protecciones.json", import.meta.url), "utf8"));
      const reglas = headers.map((r) => [r.source.replace("(.*)", "*"), ...r.headers.map((h) => `  ${h.key}: ${h.value}`)].join("\n"));
      await writeFile(new URL("_headers", dir), `${reglas.join("\n")}\n`);
    },
  },
};

// Lo que leen los buscadores. El mapa necesita la direccion final: SITIO=https://mi-pagina.com npm run build
const buscadores = {
  name: "buscadores",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const sitio = process.env.SITIO?.replace(/\/$/, "");
      await writeFile(new URL("robots.txt", dir), `User-agent: *\nAllow: /\n${sitio ? `\nSitemap: ${sitio}/sitemap.xml\n` : ""}`);
      if (sitio)
        await writeFile(new URL("sitemap.xml", dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", "/privacidad"].map((r) => `  <url><loc>${sitio}${r}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n`).join("")}</urlset>\n`);
    },
  },
};

// Todas las direcciones son relativas: la carpeta dist/ funciona en cualquier servidor, en cualquier subcarpeta
// y tambien abriendo index.html con doble clic (por eso el codigo va dentro de la pagina).
export default defineConfig({
  build: { format: "file", assetsPrefix: ".", inlineStylesheets: "always" },
  devToolbar: { enabled: false },
  integrations: [buscadores, protecciones],
  // El compactador de CSS une propiedades (font, animation) en formas que los navegadores no entienden.
  vite: { build: { cssMinify: false, assetsInlineLimit: (archivo) => /script/.test(archivo) } },
});
