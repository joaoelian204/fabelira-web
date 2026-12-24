export const REPO = "https://github.com/joaoelian204/fabelira";
// Quien lo hizo: sale en los creditos del pie.
export const AUTOR = { nombre: "joaoelian204", github: "https://github.com/joaoelian204", linkedin: "https://www.linkedin.com/in/joaoelianmoreira/" };
const ultima = `${REPO}/releases/latest/download`;
// «latest» lleva siempre a la version publicada mas reciente: no hay que tocar la pagina en cada version.
export const DESCARGAS = {
  windows: { nombre: "Windows", url: `${ultima}/Fabelira-x86_64.exe`, detalle: "Windows 10 u 11, 64 bits", peso: "56\u00a0MB" },
  linux: { nombre: "Linux", url: `${ultima}/Fabelira-x86_64.AppImage`, detalle: "Ubuntu 20.04 o posterior, 64 bits", peso: "81\u00a0MB" },
};
