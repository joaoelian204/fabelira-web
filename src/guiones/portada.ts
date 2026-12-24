import historias from "../datos/historias.json";
import { callar, dice, escribe, prepara, pulso, quieto, saltar, sonar, suena, todos, uno } from "./sonido";

const [quien, dicho, lienzo, posicion, play] = [uno("[data-quien]"), uno("[data-dicho]"), uno<HTMLCanvasElement>("[data-onda]"), uno<HTMLInputElement>("[data-posicion]"), uno<HTMLButtonElement>("[data-play]")];
const colores = ["", "", ""]; // cambian con el modo claro u oscuro
const tine = () => colores.forEach((_, i) => (colores[i] = getComputedStyle(document.documentElement).getPropertyValue(`--voz-${i + 1}`).trim()));
tine();
addEventListener("tema", () => (tine(), pinta()));
const emocion: Record<string, string> = { alegre: "con alegría", triste: "con tristeza", enojado: "con enojo", miedo: "con miedo" };
let actual = 0;
let t = 0; // por donde va la historia, en segundos
let nace = quieto.matches ? 1 : 0; // la onda crece una vez, al abrir la pagina
let puesto = -2;
let raton = -1; // 0..1 a lo ancho de la onda
let cerca = 0;
let visible = true;

const cual = (n: string) => {
  const nombres = [...new Set(historias[actual].subs.map((s) => s.quien))];
  return nombres.indexOf(n) % colores.length;
};
function pinta(ahora = 0) {
  const { picos, subs, dura } = historias[actual];
  const dpr = Math.min(devicePixelRatio, 2);
  const [w, h] = [lienzo.clientWidth, lienzo.clientHeight];
  if (lienzo.width !== Math.round(w * dpr) || lienzo.height !== Math.round(h * dpr)) {
    lienzo.width = Math.round(w * dpr);
    lienzo.height = Math.round(h * dpr);
  }
  const c = lienzo.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const paso = Math.max(8, w / 170);
  const n = Math.floor(w / paso);
  const ancho = paso * 0.56;
  const suenaYa = suena("historia");
  // Al salir de la portada la voz se apaga: la onda baja hasta quedar en silencio.
  const queda = quieto.matches || suenaYa ? 1 : 1 - Math.min(1, Math.max(0, scrollY / (innerHeight * 0.75)));
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n;
    const cuando = x * dura;
    while (s < subs.length - 1 && cuando > (subs[s].z + subs[s + 1].a) / 2) s++;
    const p = picos[Math.floor((i / n) * picos.length)];
    const llega = Math.min(1, Math.max(0, nace * 2.2 - (i / n) * 1.2));
    const voz = suenaYa ? Math.max(0, 1 - Math.abs(cuando - t) / (dura * 0.018)) : 0;
    const dedo = cerca * Math.max(0, 1 - Math.abs(x - raton) / 0.07);
    const respira = suenaYa || quieto.matches ? 0 : 0.13 * Math.sin(ahora / 620 - x * 15);
    const alto = Math.max(ancho, h * p * Math.min(1, 0.76 + respira + 0.24 * Math.max(voz, dedo)) * (1 - (1 - llega) ** 4) * queda);
    c.globalAlpha = t && cuando > t ? 0.38 : 1;
    c.fillStyle = colores[cual(subs[s].quien)];
    c.beginPath();
    c.roundRect(i * paso + (paso - ancho) / 2, (h - alto) / 2, ancho, alto, ancho / 2);
    c.fill();
  }
}

function sale() {
  // La frase anterior se despide hacia arriba mientras entra la nueva.
  if (quieto.matches || !dicho.isConnected) return;
  const copia = dicho.cloneNode(true) as HTMLElement;
  copia.removeAttribute("data-dicho");
  copia.setAttribute("aria-hidden", "true");
  copia.classList.add("adios");
  copia.style.top = `${dicho.offsetTop}px`;
  dicho.after(copia);
  copia.animate([{ opacity: 0.9 }, { opacity: 0, translate: "0 -0.45em" }], { duration: 240, easing: "ease-in", fill: "forwards" }).onfinish = () => copia.remove();
}
function texto() {
  const { subs, titulo } = historias[actual];
  const i = subs.findLastIndex((s) => t >= s.a - 0.02);
  if (i !== puesto) {
    if (puesto !== -2) sale();
    puesto = i;
    const s = subs[i];
    quien.textContent = !s ? titulo : s.tono === "normal" ? s.quien : `${s.quien}, ${emocion[s.tono]}`;
    if (s) quien.style.setProperty("--color-voz", `var(--voz-${cual(s.quien) + 1})`);
    else quien.style.removeProperty("--color-voz");
    dicho.dataset.tono = s?.tono ?? "normal";
    escribe(dicho, s?.texto ?? "Pulsa y escucha cómo suena.");
  }
  const s = subs[i];
  dice(dicho, s ? (t - s.a) / (s.z - s.a) : 1);
}
function estado(activo: boolean) {
  play.toggleAttribute("data-sonando", activo);
  play.setAttribute("aria-label", activo ? "Pausar" : "Escuchar");
}
export function escuchar() {
  estado(true);
  sonar({
    clave: "historia",
    archivo: `historias/${historias[actual].id}`,
    nombre: historias[actual].titulo,
    origen: () => uno("[data-escena]"),
    desde: t,
    cada(s) {
      t = s;
      const { picos, dura } = historias[actual];
      pulso(picos[Math.floor((s / dura) * picos.length)] ?? 0);
      posicion.value = String(t);
      texto();
      pinta();
    },
    acaba(completo) {
      estado(false);
      if (completo) t = 0;
      posicion.value = String(t);
      texto();
      pinta();
    },
  });
}
// El primer ejemplo se adelanta cuando la pagina ya esta lista, para que suene al instante. No a quien ahorra datos.
const ahorra = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
if (!ahorra) addEventListener("load", () => setTimeout(() => void prepara(`historias/${historias[0].id}`), 1200));
// Los demas, en cuanto la persona se acerca al boton.
for (const e of ["pointerenter", "focus"]) play.addEventListener(e, () => void prepara(`historias/${historias[actual].id}`));
play.addEventListener("click", () => (suena("historia") ? callar() : escuchar()));
posicion.addEventListener("input", () => {
  t = Number(posicion.value);
  if (suena("historia")) saltar(t);
  texto();
  pinta();
});
todos("[data-historia]").forEach((b, i, L) =>
  b.addEventListener("click", () => {
    if (suena("historia")) callar();
    actual = i;
    t = 0;
    puesto = -1;
    posicion.max = String(historias[i].dura);
    L.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    if (!quieto.matches) nace = 0.25;
    escuchar();
  }),
);
new ResizeObserver(() => pinta()).observe(lienzo);
posicion.addEventListener("pointermove", (e) => (raton = e.offsetX / posicion.clientWidth));

// En reposo la onda respira. Fuera de la vista no gasta nada.
if (!quieto.matches) {
  let antes = performance.now();
  let anda = 0;
  const vive = (ahora: number) => {
    const paso = Math.min(50, ahora - antes) / 1000;
    antes = ahora;
    nace = Math.min(1, nace + paso / 1.5);
    cerca += ((posicion.matches(":hover") ? 1 : 0) - cerca) * Math.min(1, paso * 9);
    if (!suena("historia")) pinta(ahora);
    anda = visible ? requestAnimationFrame(vive) : 0;
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !anda) anda = requestAnimationFrame(vive);
  }).observe(lienzo);
}
