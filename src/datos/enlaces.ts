export const REPO = "https://github.com/joaoelian204/fabelira";
// Quien lo hizo: sale en los creditos del pie.
export const AUTOR = { nombre: "joaoelian204", github: "https://github.com/joaoelian204", linkedin: "https://www.linkedin.com/in/joaoelianmoreira/" };
const ultima = `${REPO}/releases/latest/download`;
// Ponlo en true cuando la primera versión con Android ya esté en GitHub: antes, su enlace no existe.
// Enciende la descarga, el apartado con el video y los requisitos.
export const HAY_ANDROID: boolean = false;
// «latest» lleva siempre a la version publicada mas reciente: no hay que tocar la pagina en cada version.
type Descarga = { nombre: string; url: string; detalle: string; peso: string };
export const DESCARGAS: { windows: Descarga; linux: Descarga; android?: Descarga } = {
  windows: { nombre: "Windows", url: `${ultima}/Fabelira-x86_64.exe`, detalle: "Windows 10 u 11, 64 bits", peso: "56\u00a0MB" },
  linux: { nombre: "Linux", url: `${ultima}/Fabelira-x86_64.AppImage`, detalle: "Ubuntu 20.04 o posterior, 64 bits", peso: "81\u00a0MB" },
  ...(HAY_ANDROID ? { android: { nombre: "Android", url: `${ultima}/Fabelira-android.apk`, detalle: "Android 8 o posterior", peso: "19\u00a0MB" } } : {}),
};
