import { DESCARGAS } from "../datos/enlaces";
import { escuchar } from "./portada";
import { lleva, suena, uno } from "./sonido";
import "./voces";
import "./linea";
import "./movimiento";
import "./tema";

// ---- La descarga de la computadora de cada quien. Donde no se puede instalar (iPhone, Mac), primero se escucha.
const agente = navigator.userAgent;
const movil = /Android|iPhone|iPad|Mobile/i.test(agente) || (/Mac/.test(agente) && navigator.maxTouchPoints > 1);
const equipo = /Android/.test(agente) && DESCARGAS.android ? "android" : movil ? null : /Windows/.test(agente) ? "windows" : /Linux|X11/.test(agente) && !/CrOS/.test(agente) ? "linux" : null;
const principal = uno<HTMLAnchorElement>("[data-principal]");
const otro = uno<HTMLAnchorElement>("[data-otro]");
if (equipo) {
  const suya = DESCARGAS[equipo]!;
  const resto = DESCARGAS[equipo === "linux" ? "windows" : "linux"];
  principal.textContent = `Descargar para ${suya.nombre}`;
  principal.href = suya.url;
  otro.textContent = DESCARGAS.android ? "o para otro equipo" : `o para ${resto.nombre}`;
  otro.href = DESCARGAS.android ? "#descargar" : resto.url;
  const lista = uno("[data-descargas]");
  lista.dataset.equipo = equipo;
  lista.prepend(uno(`[data-sistema="${equipo}"]`));
  const nota = uno(`[data-nota="${equipo}"]`);
  nota.parentElement!.prepend(nota);
} else {
  principal.textContent = "Escuchar un ejemplo";
  principal.href = "#inicio";
  principal.addEventListener("click", (e) => (e.preventDefault(), suena("historia") || escuchar(), lleva(uno("[data-play]"))));
  otro.textContent = DESCARGAS.android ? "Es para Android, Windows y Linux" : "Es para Windows y Linux";
  otro.href = "#descargar";
}
const enviar = uno<HTMLButtonElement>("[data-compartir]");
if (movil && navigator.share) {
  enviar.hidden = false;
  enviar.addEventListener("click", () => navigator.share({ title: "Fabelira", url: location.href }).catch(() => {}));
}
