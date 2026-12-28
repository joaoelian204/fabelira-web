# Página de Fabelira

[![Recorrido por la página de Fabelira: una historia sonando, las voces en varios idiomas, la aplicación de computadora, la de Android y las descargas](docs/demo.gif)](https://fabelira.pages.dev)

[![Revisión](https://github.com/joaoelian204/fabelira-web/actions/workflows/revision.yml/badge.svg?branch=main)](https://github.com/joaoelian204/fabelira-web/actions/workflows/revision.yml)
[![Seguridad](https://github.com/joaoelian204/fabelira-web/actions/workflows/seguridad.yml/badge.svg?branch=main)](https://github.com/joaoelian204/fabelira-web/actions/workflows/seguridad.yml)

**[Ver la página](https://fabelira.pages.dev)**

Página de presentación de [Fabelira](https://github.com/joaoelian204/fabelira), la aplicación gratis para Windows, Linux y Android que convierte guiones en audio, con una voz para cada personaje y en 10 idiomas. Está hecha con [Astro](https://astro.build): el resultado es HTML y CSS con un solo guion pequeño, sin marcos de trabajo en el navegador.

- Detecta si el visitante usa Windows, Linux o Android y destaca su descarga.
- Deja escuchar las 17 voces en español, inglés, francés e italiano, y dos de ellas con cada emoción. Los otros seis idiomas se escuchan en la aplicación.
- Enseña la aplicación de computadora y la de Android en video.
- Modo claro y oscuro, según el sistema o a mano.
- Se adapta a cualquier pantalla y respeta a quien prefiere menos movimiento.
- Sin cookies ni publicidad. Las visitas se cuentan con Cloudflare Web Analytics, sin identificar a nadie, y solo en la página oficial.

## Publicarla

Se publica sola con cada cambio en `main`. Las protecciones están en `protecciones.json`, y al construir se escriben también en `_headers`, que es lo que lee Cloudflare Pages. La dirección oficial, el mapa del sitio y la imagen que sale al compartir el enlace se ponen solos.

En otro alojamiento, sube la carpeta `dist/`. Funciona también dentro de una subcarpeta, porque todas las direcciones son relativas. Indica antes la dirección final:

```bash
SITIO=https://mi-pagina.com npm run build
```

## Cambiarla

Con Node 24:

```bash
npm ci
npm run dev
npm run build
```

| Qué | Dónde |
|---|---|
| Textos | `src/components/` |
| Preguntas frecuentes | `src/datos/preguntas.json` (también las leen los buscadores) |
| Movimiento | `src/guiones/` y `src/styles/base.css` |
| Colores y letras | `src/styles/base.css` |
| Enlaces de descarga | `src/datos/enlaces.ts` (van siempre a la última versión publicada) |
| Tu nombre y tu LinkedIn | `AUTOR`, en `src/datos/enlaces.ts` |
| Voces e idiomas que se escuchan | `src/datos/voces.json` y `src/datos/idiomas.json`; los audios, en `public/audio/voces/` |
| Historias de ejemplo | `herramientas/historias.py` las prepara a partir de audios de Fabelira; `herramientas/niveles.py` mide la fuerza de las voces |
| Audios ligeros | `herramientas/aligera.sh` crea el Opus de cada `.m4a`. Los `.m4a` se quedan para los iPhone antiguos |

## Qué se hace solo

| Cuándo | Qué |
|---|---|
| En cada cambio propuesto | Se construye la página y se prueba en un navegador: pantallas, modos, descargas, audio y accesibilidad. También se analizan el código y las bibliotecas |
| Al llegar a `main` | Cloudflare Pages la publica |
| Cada lunes | Se repite el análisis de seguridad y se comprueba que la página abre y que los botones descargan |
| Cada mes | Dependabot propone las versiones nuevas de las bibliotecas |

`main` está protegida: los cambios entran por pull request y con todo en verde. Para probar lo mismo en tu equipo, después de `npm run build`:

```bash
npx playwright install chromium
npm run check
npm test
```

Los fallos de seguridad se avisan en privado: [SECURITY.md](SECURITY.md).

## Licencia

El código tiene [licencia MIT](LICENSE). Las voces de los ejemplos son sintéticas y no imitan a ninguna persona real. Tipografías: Archivo y Manrope, con licencia OFL (en `src/assets/fuentes/`).
