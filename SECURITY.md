# Seguridad

## Avisar de un fallo

**No abras un issue público.** Usa [Report a vulnerability](../../security/advisories/new), en la pestaña Security: es privado. Es un proyecto personal y no hay un plazo garantizado de respuesta.

Los fallos de la aplicación se avisan en [el repositorio de Fabelira](https://github.com/joaoelian204/fabelira/security/advisories/new).

## Cómo se protege

- La página no tiene cuentas, formularios, cookies ni servicios de terceros. Solo guarda en tu navegador si elegiste el modo claro o el oscuro.
- El navegador bloquea lo que no venga de la propia página (Content-Security-Policy, en `protecciones.json`).
- Nada llega a `main` sin pasar las pruebas, el análisis del código (CodeQL) y el de las bibliotecas, que se repiten cada lunes.
- Las bibliotecas y las automatizaciones están fijadas a una versión exacta.
