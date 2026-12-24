import { quieto, uno } from "./sonido";

// Manda el modo de la computadora hasta que la persona elige otro. Lo primero lo decide el guion del <head>, antes de pintar.
const raiz = document.documentElement;
const claro = matchMedia("(prefers-color-scheme: light)");
const boton = uno("[data-tema-boton]");
const delSistema = () => (claro.matches ? "claro" : "oscuro");
function guardado(valor?: string | null) {
  try {
    if (valor === undefined) return localStorage.getItem("tema");
    if (valor === null) localStorage.removeItem("tema");
    else localStorage.setItem("tema", valor);
  } catch {} // sin permiso para guardar se recuerda solo durante la visita
  return null;
}
function pon(tema: string) {
  raiz.dataset.tema = tema;
  boton.setAttribute("aria-label", tema === "claro" ? "Cambiar a modo oscuro" : "Cambiar a modo claro");
  document.querySelector('meta[name="theme-color"]')!.setAttribute("content", getComputedStyle(raiz).getPropertyValue("--fondo").trim());
  dispatchEvent(new Event("tema"));
}
pon(raiz.dataset.tema ?? "oscuro");
claro.addEventListener("change", () => guardado() || pon(delSistema()));

boton.addEventListener("click", () => {
  const nuevo = raiz.dataset.tema === "claro" ? "oscuro" : "claro";
  guardado(nuevo === delSistema() ? null : nuevo);
  if (!document.startViewTransition || quieto.matches) return pon(nuevo);
  // El modo nuevo se abre desde el boton, igual que los colores de las emociones.
  const r = boton.getBoundingClientRect();
  const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
  document.startViewTransition(() => pon(nuevo)).ready.then(() =>
    raiz.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 650, easing: "cubic-bezier(0.3, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }),
  ).catch(() => {});
});
