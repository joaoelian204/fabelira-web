// Un solo sonido en toda la pagina: lo nuevo calla lo anterior.
export const quieto = matchMedia("(prefers-reduced-motion: reduce)");
// Modo ligero: lo decide el <head> por el tipo de equipo, o movimiento.ts si ve que la pagina va a tirones.
export const ligero = () => document.documentElement.classList.contains("ligero");
export const uno = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const todos = <T extends HTMLElement = HTMLButtonElement>(s: string) => [...document.querySelectorAll<T>(s)];

interface Pista {
  clave: string;
  archivo: string;
  nombre: string; // lo que dice el reproductor pequeno
  origen: () => Element; // donde se ve lo que suena
  desde?: number;
  cada: (segundo: number, dura: number) => void;
  acaba: (completo: boolean) => void;
}
// Cada archivo se baja entero, una sola vez, y se reproduce desde la memoria: no se corta a la mitad y suena en Safari
// aunque el servidor no entregue los archivos por partes (Cloudflare no lo hace).
const bajados = new Map<string, Promise<string>>();
export function traer(ruta: string) {
  let llega = bajados.get(ruta);
  if (!llega) {
    llega = fetch(ruta)
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => URL.createObjectURL(b))
      .catch(() => (bajados.delete(ruta), ruta)); // al abrir la pagina con doble clic no se puede: va directo
    bajados.set(ruta, llega);
  }
  return llega;
}
const audio = new Audio();
audio.preload = "none";
let formato = audio.canPlayType('audio/webm; codecs="opus"') ? "webm" : "m4a";
export const prepara = (archivo: string) => traer(`./audio/${archivo}.${formato}`);
// Un instante de silencio: Safari solo deja sonar lo que empieza en el mismo toque de la persona.
const SILENCIO = "data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==";
let pista: Pista | null = null;
let lista = false; // ya esta puesto el audio de verdad

export const suena = (clave: string) => pista?.clave === clave;
export const hayAudio = () => pista !== null;
export function saltar(s: number) {
  if (lista) audio.currentTime = s;
  else if (pista) pista.desde = s;
}
// La textura del fondo se aviva con la fuerza de la voz (0 a 1).
const textura = uno("[data-textura]");
let aviva = 0;
export function pulso(n: number) {
  if (quieto.matches || ligero()) return;
  aviva += (n - aviva) * 0.12;
  textura.style.opacity = (0.62 + aviva * 0.38).toFixed(3);
}
export function callar(completo = false) {
  audio.pause();
  const p = pista;
  pista = null;
  lista = false;
  aviva = 0;
  textura.style.opacity = "";
  p?.acaba(completo);
  asoma();
}
export function sonar(p: Pista) {
  callar();
  pista = p;
  mini.nombre.textContent = p.nombre;
  audio.src = SILENCIO;
  audio.play().catch(() => {});
  void pon(p);
  requestAnimationFrame(cuadro);
}
async function pon(p: Pista) {
  const url = await prepara(p.archivo);
  if (pista !== p) return; // mientras llegaba, la persona eligio otra cosa
  lista = true;
  audio.src = url;
  if (p.desde) audio.currentTime = p.desde;
  audio.play().catch((e) => pista === p && e.name === "NotAllowedError" && callar());
}
function cuadro() {
  if (!pista) return;
  if (lista) pista.cada(audio.currentTime, audio.duration || 0);
  requestAnimationFrame(cuadro);
}
audio.addEventListener("ended", () => lista && callar(true));
audio.addEventListener("error", () => {
  if (!pista || !lista) return;
  if (formato === "m4a") return callar();
  formato = "m4a"; // decia que podia con el ligero y no pudo
  lista = false;
  void pon(pista);
});

// Quien baja por la pagina sigue viendo que suena y puede pararlo.
const caja = uno("[data-mini]");
const mini = { nombre: uno("[data-mini-nombre]"), ir: uno("[data-mini-ir]"), va: uno("[data-mini-va]") };
function asoma() {
  let fuera = false;
  if (pista) {
    const r = pista.origen().getBoundingClientRect();
    fuera = r.bottom < r.height * 0.35 || r.top > innerHeight - r.height * 0.35;
    mini.va.style.scale = `${lista && audio.duration ? audio.currentTime / audio.duration : 0} 1`;
  }
  caja.toggleAttribute("data-visible", fuera);
  caja.inert = !fuera;
}
audio.addEventListener("timeupdate", asoma);
addEventListener("scroll", () => pista && asoma(), { passive: true });
uno("[data-mini-para]").addEventListener("click", () => callar());
mini.ir.addEventListener("click", () => pista && lleva(pista.origen()));

// La pagina solo se mueve sola si la persona no la esta moviendo.
let tocada = -1e9;
for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, () => (tocada = performance.now()), { passive: true });
export const lleva = (e: Element) => e.scrollIntoView({ block: "center", behavior: quieto.matches ? "auto" : "smooth" });
export function acompana(e: Element) {
  const r = e.getBoundingClientRect();
  if (performance.now() - tocada > 2500 && (r.top < 80 || r.bottom > innerHeight - 80)) lleva(e);
}

// Cada palabra se enciende cuando la voz llega a ella (reparte la frase segun el largo de las palabras).
export function escribe(caja: HTMLElement, texto: string) {
  caja.replaceChildren(
    ...texto.split(" ").flatMap((p, i) => {
      const s = document.createElement("span");
      s.className = "w";
      s.textContent = p;
      return i ? [" ", s] : [s];
    }),
  );
}
export function dice(caja: HTMLElement, parte: number) {
  const palabras = [...caja.children];
  const total = caja.textContent!.length;
  let van = 0;
  for (const w of palabras) {
    w.toggleAttribute("data-dicha", van / total <= parte);
    van += w.textContent!.length + 1;
  }
}
// Marca un boton de escuchar como activo o parado.
export function boton(clave: string, activo: boolean) {
  const b = uno(`[data-oir="${clave}"]`);
  b.toggleAttribute("data-sonando", activo);
  b.querySelector("span")!.textContent = activo ? "Parar" : b.dataset.texto!;
}
