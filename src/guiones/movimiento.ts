import { ligero, quieto, todos, traer, uno } from "./sonido";

// ---- Entradas y salidas. El estado dice por donde esta: abajo, dentro o arriba.
if (!quieto.matches) {
  const mira = new IntersectionObserver(
    (L) =>
      L.forEach((e) => {
        const t = e.target as HTMLElement;
        // En modo ligero cada cosa entra una vez y se queda: al deslizar rapido, salir y volver a entrar parece un parpadeo.
        if (ligero() && (e.isIntersecting || e.boundingClientRect.top < innerHeight / 2)) {
          t.dataset.entra = "dentro";
          mira.unobserve(t);
        } else t.dataset.entra = e.isIntersecting ? "dentro" : e.boundingClientRect.top > innerHeight / 2 ? "abajo" : "arriba";
      }),
    { rootMargin: "-13% 0px -14% 0px" },
  );
  todos("[data-entra]").forEach((e) => mira.observe(e));

  // La textura de cada campo solo se mueve cuando se ve.
  const cerca = new IntersectionObserver((L) => L.forEach((e) => e.target.toggleAttribute("data-cerca", e.isIntersecting)));
  todos(".campo").forEach((e) => cerca.observe(e));

  // ---- Lo que depende de cuanto se ha bajado
  const hoja = uno("[data-hoja]");
  const letras = todos<HTMLElement>("[data-hoja] .w");
  const reparto = todos<HTMLElement>("[data-aparece]");
  const marco = uno("[data-marco]");
  const final = uno("[data-final]");
  const parte = (e: Element, a: number, b: number) => {
    // 0 cuando el borde de arriba esta en «a» (de alto de pantalla), 1 cuando esta en «b»
    const y = e.getBoundingClientRect().top / innerHeight;
    return Math.min(1, Math.max(0, (a - y) / (a - b)));
  };
  let pedido = 0;
  const mueve = () => {
    pedido = 0;
    const r = hoja.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight * 1.2) {
      const van = Math.min(1, Math.max(0, (innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.22))) * letras.length;
      letras.forEach((w, i) => w.toggleAttribute("data-dicha", i < van));
      reparto.forEach((d) => d.toggleAttribute("data-visible", van > Number(d.dataset.aparece)));
    }
    if (ligero()) return;
    marco.style.setProperty("--k", parte(marco, 1, 0.25).toFixed(4));
    final.style.setProperty("--k", parte(final, 0.95, 0.3).toFixed(4));
  };
  const pide = () => (pedido ||= requestAnimationFrame(mueve));
  addEventListener("scroll", pide, { passive: true });
  addEventListener("resize", pide);
  mueve();

  // Si al bajar la pagina va a tirones, pasa a modo ligero sola.
  let [antes, cuenta, lentos] = [0, 0, 0];
  const vigila = (ahora: number) => {
    const tardo = ahora - antes;
    antes = ahora;
    if (tardo < 250) {
      cuenta++;
      if (tardo > 30) lentos++;
    }
    if (cuenta < 90) return void requestAnimationFrame(vigila);
    if (lentos > 25) {
      document.documentElement.classList.add("ligero");
      for (const e of [marco, final]) e.style.removeProperty("--k");
    }
  };
  if (!ligero()) addEventListener("scroll", () => requestAnimationFrame((n) => ((antes = n), requestAnimationFrame(vigila))), { once: true, passive: true });
}

// ---- El boton de volver arriba solo sale cuando ya se dejo atras la portada
const subir = uno("[data-subir]");
const asoma = () => subir.toggleAttribute("data-oculto", scrollY < innerHeight * 0.7);
addEventListener("scroll", asoma, { passive: true });
asoma();
subir.addEventListener("click", (e) => {
  e.preventDefault();
  scrollTo({ top: 0, behavior: quieto.matches ? "auto" : "smooth" });
  uno("header a").focus({ preventScroll: true });
});

// ---- El menu de pantallas estrechas se cierra al elegir, al tocar fuera y con Escape
const menu = uno<HTMLDetailsElement>("[data-menu]");
document.addEventListener("click", (e) => (!menu.contains(e.target as Node) || (e.target as Element).closest("a")) && (menu.open = false));
menu.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  menu.open = false;
  menu.querySelector("summary")!.focus();
});

// ---- El video solo se descarga y se mueve cuando esta a la vista. Los pasos avanzan con el.
todos<HTMLVideoElement>("[data-video]").forEach((video) => {
  const suyo = video.closest("section")!;
  const control = suyo.querySelector<HTMLButtonElement>("[data-video-boton]")!;
  const pasos = [...suyo.querySelectorAll<HTMLElement>("[data-paso]")];
  const cortes = [...pasos.map((p) => Number(p.dataset.paso)), Infinity];
  let parado = quieto.matches;
  function pinta() {
    const s = video.currentTime;
    pasos.forEach((p, i) => {
      const fin = Math.min(cortes[i + 1], video.duration || 22.7);
      p.toggleAttribute("data-ahora", s >= cortes[i] && s < cortes[i + 1]);
      p.style.setProperty("--va", String(Math.min(1, Math.max(0, (s - cortes[i]) / (fin - cortes[i])))));
    });
    if (!video.paused) requestAnimationFrame(pinta);
  }
  const marca = (activo: boolean) => {
    control.toggleAttribute("data-sonando", activo);
    control.setAttribute("aria-label", activo ? "Pausar el video" : "Reproducir el video");
    requestAnimationFrame(pinta);
  };
  video.addEventListener("play", () => marca(true));
  video.addEventListener("pause", () => marca(false));
  video.addEventListener("seeked", pinta);
  // Los telefonos reciben el mismo video con menos puntos: en su pantalla no se nota y pesa menos.
  const archivo = () => video.dataset.video || (video.clientWidth * devicePixelRatio <= 1200 ? "fabelira-telefono" : "fabelira");
  let puesto: Promise<void> | null = null;
  let seVe = false;
  const pon = () => (puesto ??= traer(`./video/${archivo()}.mp4`).then((u) => void (video.src = u)));
  const corre = (desde?: number) =>
    pon().then(() => {
      if (desde !== undefined) video.currentTime = desde;
      if (seVe && !parado) return video.play();
    }).catch(() => {});
  control.addEventListener("click", () => {
    parado = !video.paused;
    if (parado) video.pause();
    else void corre();
  });
  pasos.forEach((p) =>
    p.querySelector("button")!.addEventListener("click", () => {
      parado = false;
      void corre(Number(p.dataset.paso) + 0.05);
    }),
  );
  new IntersectionObserver(([e]) => {
    seVe = e.isIntersecting;
    if (seVe && !parado) void corre();
    else video.pause();
  }, { threshold: 0.35 }).observe(video);
});
