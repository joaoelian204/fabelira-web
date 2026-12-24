import historias from "../datos/historias.json";
import { boton, callar, hayAudio, pulso, quieto, saltar, sonar, suena, todos, uno } from "./sonido";

// La linea de tiempo avanza sola, como en un editor de video: sin sonido mientras se mira, con sonido al pulsar.
const ventana = uno("[data-ventana]");
const pista = uno("[data-pista]");
const aguja = uno("[data-aguja]");
const frases = todos("[data-frase]");
const inicios = frases.map((f) => Number(f.dataset.frase));
const DURA = Number(pista.dataset.dura);
let t = 0;
let libre = 0; // hasta cuando manda la mano de la persona
let sola = false; // avanza sin sonido
let parada = quieto.matches; // la persona la paro
let antes = 0;

function coloca() {
  const s = pista.offsetWidth / DURA;
  aguja.style.translate = `${t * s}px 0`;
  const i = inicios.findLastIndex((a) => t >= a - 0.02);
  frases.forEach((f, k) => f.toggleAttribute("data-suena", k === i));
  if (performance.now() > libre) ventana.scrollLeft = t * s + pista.offsetLeft - ventana.clientWidth * 0.38;
}
function anda(ahora: number) {
  if (!sola) return;
  const paso = Math.min(100, ahora - antes) / 1000;
  antes = ahora;
  // Se detiene mientras alguien la mira de cerca, la recorre o escucha otra cosa.
  if (!hayAudio() && ahora > libre && !ventana.matches(":hover, :focus-within")) {
    t += paso;
    if (t >= DURA) t = 0;
    coloca();
  }
  requestAnimationFrame(anda);
}
function arranca(si: boolean) {
  if (si === sola) return;
  sola = si;
  antes = performance.now();
  if (si) requestAnimationFrame(anda);
}
function oye(desde: number) {
  parada = true;
  arranca(false);
  libre = 0;
  if (suena("linea")) return void saltar(desde);
  sonar({
    clave: "linea",
    archivo: "historias/foto",
    nombre: "La foto",
    origen: () => ventana,
    desde,
    cada(s) {
      t = s || t;
      pulso(historias[0].picos[Math.floor((s / DURA) * historias[0].picos.length)] ?? 0);
      coloca();
    },
    acaba(completo) {
      boton("linea", false);
      if (completo) t = 0;
      coloca();
    },
  });
  boton("linea", true);
}
frases.forEach((f, i) => f.addEventListener("click", () => (suena("linea") && f.hasAttribute("data-suena") ? callar() : oye(inicios[i]))));
uno('[data-oir="linea"]').addEventListener("click", () => (suena("linea") ? callar() : oye(inicios[Math.max(0, inicios.findLastIndex((a) => t >= a))])));
for (const e of ["wheel", "touchmove", "pointerdown", "keydown"])
  ventana.addEventListener(e, (x) => {
    if (x instanceof WheelEvent && Math.abs(x.deltaX) < Math.abs(x.deltaY) && !x.shiftKey) return; // solo pasaba de largo
    libre = performance.now() + 2500;
  }, { passive: true });
new IntersectionObserver(([e]) => arranca(e.isIntersecting && !parada), { threshold: 0.6 }).observe(ventana);
new ResizeObserver(() => coloca()).observe(pista);
