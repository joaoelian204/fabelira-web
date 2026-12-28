# Seguridad

## Avisar de un fallo

**No abras un issue público.** Usa [Report a vulnerability](../../security/advisories/new), en la pestaña Security: es privado. Es un proyecto personal y no hay un plazo garantizado de respuesta.

Los fallos de la aplicación se avisan en [el repositorio de Fabelira](https://github.com/joaoelian204/fabelira/security/advisories/new).

## Cómo se protege

- La página no tiene cuentas, formularios ni cookies. Solo guarda en tu navegador si elegiste el modo claro o el oscuro.
- Lo único de terceros es Cloudflare Web Analytics, que cuenta las visitas sin cookies y sin identificar a nadie. Solo está en la página oficial.
- El navegador bloquea lo que no venga de la propia página o de ese contador (Content-Security-Policy, en `protecciones.json`).
- Nada llega a `main` sin pasar las pruebas, el análisis del código (CodeQL) y el de las bibliotecas, que se repiten cada lunes.
- Las bibliotecas y las automatizaciones están fijadas a una versión exacta.
