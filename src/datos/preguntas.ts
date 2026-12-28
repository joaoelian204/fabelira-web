import { HAY_ANDROID } from "./enlaces";
import todas from "./preguntas.json";

export default todas.map(([p, r]) => [
  p,
  HAY_ANDROID && p === "¿Qué necesito para usarlo?" ? "Un teléfono con Android 8 o posterior y los servicios de Google, o una computadora de 64 bits con Windows o Linux. Además, internet y una cuenta de Google." : r,
]);
