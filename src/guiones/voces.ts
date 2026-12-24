import niveles from "../datos/niveles.json";
import { acompana, boton, callar, dice, hayAudio, prepara, pulso, quieto, sonar, suena, todos, uno } from "./sonido";

// La fuerza de la voz en un instante, de 0 a 1, suavizada entre medidas.
const fuerza = (clave: string, s: number) => {
  const n = (niveles as Record<string, string>)[clave];
  const i = Math.max(0, s * 12 - 0.5);
  const [a, b] = [Number(n[Math.floor(i)] ?? 0), Number(n[Math.floor(i) + 1] ?? 0)];
  return (a + (b - a) * (i % 1)) / 9;
};

// ---- Las dieciseis voces: una suelta, o todas seguidas sin tocar nada
const voces = todos("[data-voz]");
let seguidas = false;
function habla(b: HTMLButtonElement) {
  const nombre = b.querySelector<HTMLElement>(".nombre")!;
  const clave = `voces/${b.dataset.voz}`;
  sonar({
    clave,
    archivo: clave,
    nombre: nombre.textContent!,
    origen: () => b,
    cada(s, dura) {
      nombre.style.setProperty("--va", String(dura ? s / dura : 0));
      pulso(fuerza(clave, s));
      if (!quieto.matches) nombre.style.setProperty("--n", fuerza(clave, s).toFixed(3));
    },
    acaba(completo) {
      b.setAttribute("aria-pressed", "false");
      nombre.style.removeProperty("--va");
      nombre.style.removeProperty("--n");
      const otra = voces[voces.indexOf(b) + 1];
      if (seguidas && completo && otra) setTimeout(() => seguidas && (hayAudio() ? ((seguidas = false), boton("voces", false)) : habla(otra)), 350);
      else (seguidas = false), boton("voces", false);
    },
  });
  b.setAttribute("aria-pressed", "true");
  if (!seguidas) return;
  acompana(b);
  const otra = voces[voces.indexOf(b) + 1];
  if (otra) void prepara(`voces/${otra.dataset.voz}`); // la proxima entra sin espera
}
voces.forEach((b) =>
  b.addEventListener("click", () => {
    const era = suena(`voces/${b.dataset.voz}`);
    seguidas = false;
    boton("voces", false);
    if (era) callar();
    else habla(b);
  }),
);
uno('[data-oir="voces"]').addEventListener("click", () => {
  if (seguidas) {
    seguidas = false;
    boton("voces", false);
    return voces.some((b) => suena(`voces/${b.dataset.voz}`)) ? callar() : undefined;
  }
  callar();
  seguidas = true;
  boton("voces", true);
  habla(voces[0]);
});

// ---- Las emociones: al terminar una sigue la proxima, hasta oir las cuatro
const campo = uno("[data-emociones]");
const botones = todos("[data-emocion]");
let actor = "emma";
let quedan = 0;
let mancha: HTMLElement | null = null;
const frase = () => campo.querySelector<HTMLElement>(`.dicho[data-tono="${campo.dataset.tono}"]`)!;
function cambia(tono: string, desde: Element) {
  if (tono === campo.dataset.tono) return;
  mancha?.remove();
  campo.style.background = "";
  const antes = getComputedStyle(campo).backgroundColor;
  campo.dataset.tono = tono;
  botones.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.emocion === tono)));
  campo.querySelectorAll<HTMLElement>(".dicho").forEach((p) => (p.hidden = p.dataset.tono !== tono));
  if (quieto.matches) return;
  // El color de la emocion sale del boton y se come la seccion.
  const [c, r] = [campo.getBoundingClientRect(), desde.getBoundingClientRect()];
  const punto = `${r.left + r.width / 2 - c.left}px ${r.top + r.height / 2 - c.top}px`;
  const m = (mancha = document.createElement("i"));
  m.className = "mancha";
  m.style.background = "var(--campo)";
  campo.style.background = antes;
  campo.prepend(m);
  m.animate([{ clipPath: `circle(0px at ${punto})` }, { clipPath: `circle(${Math.hypot(c.width, c.height)}px at ${punto})` }], { duration: 750, easing: "cubic-bezier(0.3, 0, 0.2, 1)" }).onfinish = () => {
    if (mancha !== m) return;
    campo.style.background = "";
    m.remove();
  };
}
function actua() {
  const tono = campo.dataset.tono!;
  const clave = `tonos/${actor}-${tono}`;
  const p = frase();
  boton("emociones", true);
  sonar({
    clave,
    archivo: clave,
    nombre: `${actor === "emma" ? "Emma" : "Damián"}, ${tono === "miedo" ? "con miedo" : tono}`,
    origen: () => p,
    cada(s, dura) {
      pulso(fuerza(clave, s));
      if (dura) dice(p, (s / dura) * 1.04);
    },
    acaba(completo) {
      dice(p, 1);
      boton("emociones", false);
      if (!completo || --quedan <= 0) return;
      const b = botones[(botones.findIndex((x) => x.dataset.emocion === tono) + 1) % botones.length];
      cambia(b.dataset.emocion!, b);
      actua();
    },
  });
  dice(p, 0);
  const proxima = botones[(botones.findIndex((x) => x.dataset.emocion === tono) + 1) % botones.length];
  if (quedan > 1) void prepara(`tonos/${actor}-${proxima.dataset.emocion}`);
}
botones.forEach((b) =>
  b.addEventListener("click", () => {
    callar();
    quedan = botones.length;
    cambia(b.dataset.emocion!, b);
    actua();
  }),
);
todos("[data-actor]").forEach((b, _, L) =>
  b.addEventListener("click", () => {
    callar();
    quedan = botones.length;
    actor = b.dataset.actor!;
    L.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    actua();
  }),
);
uno('[data-oir="emociones"]').addEventListener("click", () => {
  if (suena(`tonos/${actor}-${campo.dataset.tono}`)) return callar();
  quedan = botones.length;
  actua();
});
