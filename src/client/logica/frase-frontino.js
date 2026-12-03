import { textos } from '../textos.js';

/**
 * Qué dice Frontino tras confirmar. En la última pregunta no puede hablar de otra
 * pregunta ni de seguir.
 *
 * @param {boolean} esCorrecta
 * @param {boolean} esUltima
 */
export function fraseFrontino(esCorrecta, esUltima) {
  const { acierto, fallo, aciertoUltima, falloUltima } = textos.frontino;
  if (esCorrecta) return esUltima ? aciertoUltima : acierto;
  return esUltima ? falloUltima : fallo;
}
