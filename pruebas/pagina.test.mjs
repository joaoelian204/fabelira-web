// Abre dist/ en un navegador real, con las protecciones de protecciones.json y sin entregar archivos por partes, como Cloudflare.
// Antes: npm run build
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { after, before, test } from "node:test";
import { HAY_ANDROID } from "../src/datos/enlaces.ts";
import AxeBuilder from "@axe-core/playwright";
import { chromium, webkit } from "playwright";

const RAIZ = join(import.meta.dirname, "..");
const TIPOS = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png", ".avif": "image/avif", ".woff2": "font/woff2", ".webm": "audio/webm", ".m4a": "audio/mp4", ".mp4": "video/mp4" };
const SISTEMAS = {
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36",
  linux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
  telefono: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36",
};
let servidor, navegador, URL_LOCAL;

before(async () => {
  const { headers } = JSON.parse(await readFile(join(RAIZ, "protecciones.json"), "utf8"));
  const protecciones = Object.fromEntries(headers[0].headers.map((h) => [h.key, h.value]));
  servidor = createServer(async (pide, da) => {
    const ruta = new URL(pide.url, "http://x").pathname;
    const archivo = ruta === "/" ? "/index.html" : ruta;
    try {
      const datos = await readFile(join(RAIZ, "dist", archivo));
      da.writeHead(200, { ...protecciones, "Content-Type": TIPOS[extname(archivo)] ?? "text/plain" }).end(datos);
    } catch {
      da.writeHead(404).end();
    }
  });
  await new Promise((listo) => servidor.listen(0, "127.0.0.1", listo));
  URL_LOCAL = `http://127.0.0.1:${servidor.address().port}/`;
  navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
});
after(async () => {
  await navegador?.close();
  servidor?.close();
});

/** Abre la página, hace algo con ella y comprueba que no hubo errores. */
async function abre(opciones, haz) {
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, ...opciones });
  const p = await contexto.newPage();
  p.setDefaultTimeout(10_000);
  const errores = [];
  p.on("pageerror", (e) => errores.push(e.message));
  p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  p.on("response", (r) => r.status() >= 400 && errores.push(`${r.status()} ${r.url()}`));
  await p.goto(URL_LOCAL);
  await haz(p);
  await contexto.close();
  assert.deepEqual(errores, []);
}
const tema = (p) => p.evaluate(() => document.documentElement.dataset.tema);

for (const width of [320, 390, 820, 1440, 2560])
  test(`cabe en ${width} de ancho`, () =>
    abre({ viewport: { width, height: 900 } }, async (p) => {
      for (let i = 0; i < 12; i++) {
        await p.evaluate((n) => scrollTo({ top: (n / 11) * document.body.scrollHeight, behavior: "instant" }), i);
        await p.waitForTimeout(80);
        assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "algo se sale por el lado");
      }
    }));

for (const [sistema, boton, primero] of [
  ["windows", "Descargar para Windows", "windows"],
  ["linux", "Descargar para Linux", "linux"],
  ["telefono", HAY_ANDROID ? "Descargar para Android" : "Escuchar un ejemplo", HAY_ANDROID ? "android" : null],
  ["iphone", "Escuchar un ejemplo", null],
])
  test(`ofrece lo que sirve en ${sistema}`, () =>
    abre({ userAgent: SISTEMAS[sistema] }, async (p) => {
      assert.equal((await p.textContent("[data-principal]")).trim(), boton);
      if (primero) assert.equal(await p.getAttribute("[data-descargas] > :first-child", "data-sistema"), primero);
    }));

for (const colorScheme of ["light", "dark"])
  for (const width of [390, 1440])
    test(`la puede usar cualquiera: ${colorScheme}, ${width}`, () =>
      abre({ colorScheme, reducedMotion: "reduce", viewport: { width, height: 900 } }, async (p) => {
        const { violations } = await new AxeBuilder({ page: p }).analyze();
        assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), []);
      }));

test("sigue el modo del sistema y recuerda el elegido a mano", () =>
  abre({ colorScheme: "light" }, async (p) => {
    assert.equal(await tema(p), "claro");
    await p.click("[data-tema-boton]");
    await p.waitForFunction(() => document.documentElement.dataset.tema === "oscuro");
    await p.reload();
    assert.equal(await tema(p), "oscuro");
  }));

/** Pulsa y espera a que la voz avance de verdad. Devuelve los audios que pidió. */
async function suena(p) {
  await p.click("[data-play]");
  await p.waitForFunction(() => Number(document.querySelector("[data-posicion]").value) > 0.5);
  assert.ok(await p.locator("[data-play][data-sonando]").count(), "dejó de sonar");
  return p.evaluate(() => performance.getEntriesByType("resource").filter((r) => r.name.includes("/audio/")).map((r) => r.name.split("/audio/")[1]));
}
test("la historia suena en el formato ligero y se baja una sola vez", () =>
  abre({}, async (p) => {
    assert.deepEqual(await suena(p), ["historias/foto.webm"]);
    await p.click("[data-play]");
    await p.click("[data-frase] >> nth=3");
    await p.waitForFunction(() => document.querySelectorAll("[data-frase]")[3].hasAttribute("data-suena"));
    assert.equal(await p.evaluate(() => performance.getEntriesByName(new URL("audio/historias/foto.webm", location).href).length), 1);
  }));

test("una voz sigue siendo la misma al cambiar de idioma", () =>
  abre({}, async (p) => {
    await p.click('[data-voz="emma"]');
    await p.waitForFunction(() => performance.getEntriesByType("resource").some((r) => r.name.endsWith("voces/emma-es.webm")));
    await p.click('[data-idioma="it"]');
    await p.waitForFunction(() => performance.getEntriesByType("resource").some((r) => r.name.endsWith("voces/emma-it.webm")));
    assert.equal(await p.getAttribute('[data-voz="emma"]', "aria-pressed"), "true");
    assert.deepEqual(await p.$$eval('[data-idioma][aria-pressed="true"]', (b) => b.map((x) => x.dataset.idioma)), ["it"]);
  }));

test("al escuchar todas, cada voz cambia el idioma y el color", () =>
  abre({ reducedMotion: "reduce" }, async (p) => {
    const color = () => p.$eval("[data-elenco]", (e) => getComputedStyle(e).backgroundColor);
    const antes = await color();
    // cada voz dura un instante: basta con ver que pasa a la siguiente
    await p.evaluate(() => (HTMLMediaElement.prototype.play = function () { setTimeout(() => this.dispatchEvent(new Event("ended")), 150); return Promise.resolve(); }));
    await p.click('[data-oir="voces"]');
    await p.waitForFunction(() => document.querySelector("[data-elenco]").dataset.elenco === "fr");
    assert.notEqual(await color(), antes);
    assert.deepEqual(await p.$$eval('[data-idioma][aria-pressed="true"]', (b) => b.length), 1);
  }));

test("suena también donde no se admite el formato ligero", () =>
  abre({}, async (p) => {
    await p.addInitScript(() => (HTMLMediaElement.prototype.canPlayType = () => ""));
    await p.reload();
    assert.deepEqual(await suena(p), ["historias/foto.m4a"]);
  }));

test("suena en el motor de Safari", { skip: !process.env.CI }, async () => {
  const safari = await webkit.launch();
  const p = await safari.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(URL_LOCAL);
  await suena(p);
  await safari.close();
});

for (const [width, archivo] of [[390, "fabelira-telefono.mp4"], [1440, "fabelira.mp4"]])
  test(`el video se mueve al verlo: ${width}`, () =>
    abre({ viewport: { width, height: 800 } }, async (p) => {
      const pide = p.waitForRequest((r) => r.url().endsWith(".mp4"));
      await p.evaluate(() => document.querySelector("[data-video]").scrollIntoView({ block: "center", behavior: "instant" }));
      assert.ok((await pide).url().endsWith(`/${archivo}`));
      await p.waitForFunction(() => document.querySelector("[data-video]").currentTime > 0.3);
      await p.click("[data-paso] >> nth=1");
      await p.waitForFunction(() => document.querySelector("[data-video]").currentTime > 8.7);
    }));

test("el video de Android se mueve y sus pasos no tocan el otro", { skip: !HAY_ANDROID }, () =>
  abre({ viewport: { width: 390, height: 800 } }, async (p) => {
    await p.evaluate(() => document.querySelector('[data-video="android"]').scrollIntoView({ block: "center", behavior: "instant" }));
    await p.waitForFunction(() => document.querySelector('[data-video="android"]').currentTime > 0.3);
    await p.click("#android [data-paso] >> nth=2");
    await p.waitForFunction(() => document.querySelector('[data-video="android"]').currentTime > 15.2);
    assert.equal(await p.evaluate(() => document.querySelector("#aplicacion [data-video]").currentTime), 0);
  }));

test("el menú lleva a su sitio y el botón regresa arriba", () =>
  abre({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }, async (p) => {
    assert.equal(await p.isVisible("[data-subir]"), false);
    await p.click("[data-menu] summary");
    await p.click('[data-menu] a:text-is("Términos")');
    await p.waitForFunction(() => Math.abs(document.querySelector("#legal").getBoundingClientRect().top) < 5);
    assert.equal(await p.evaluate(() => document.querySelector("[data-menu]").open), false);
    await p.click("[data-subir]");
    await p.waitForFunction(() => scrollY === 0);
  }));

test("en un teléfono nada mueve ni redibuja la pantalla entera", () =>
  abre({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (p) => {
    const mueven = await p.evaluate(() => [
      ...document.getAnimations().filter((a) => a.effect.target.matches(".textura, .campo") && a.playState === "running").map((a) => a.animationName),
      ...[...document.querySelectorAll(".campo")].filter((c) => getComputedStyle(c).clipPath !== "none").map(() => "recorte"),
    ]);
    assert.deepEqual(mueven, []);
    // Lo que ya entro no vuelve a salir: al deslizar rapido pareceria un parpadeo.
    for (const top of [4000, 0, 4000]) {
      await p.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
      await p.waitForTimeout(250);
    }
    assert.equal(await p.locator('[data-entra="arriba"]').count(), 0);
  }));

for (const colorScheme of ["light", "dark"])
  for (const width of [320, 1440])
    test(`la política de privacidad se lee bien: ${colorScheme}, ${width}`, () =>
      abre({ colorScheme, viewport: { width, height: 900 } }, async (p) => {
        await p.click('footer a:text-is("Política de privacidad")');
        await p.waitForURL("**/privacidad.html");
        assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "algo se sale por el lado");
        const { violations } = await new AxeBuilder({ page: p }).analyze();
        assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), []);
        await p.click(".marca");
        await p.waitForSelector("[data-principal]");
      }));

test("cada enlace interno lleva a algo que existe", () =>
  abre({}, async (p) => {
    const rotos = await p.$$eval('a[href^="#"]', (a) => a.map((x) => x.getAttribute("href")).filter((h) => !document.querySelector(h)));
    assert.deepEqual(rotos, []);
  }));
