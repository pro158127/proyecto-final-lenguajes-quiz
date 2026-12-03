/**
 * Qué debe ofrecer la pantalla ante cada error (docs/CONTRATOS_API.md).
 *
 * @typedef {'corregir-alias' | 'corregir-avatar' | 'reintentar' | 'recuperar-partida' | 'ver-resultado' | 'volver-inicio'} AccionError
 */

/** @type {Readonly<Record<string, AccionError>>} */
const ACCIONES = Object.freeze({
  INVALID_ALIAS: 'corregir-alias',
  INVALID_AVATAR: 'corregir-avatar',
  // La opción queda bloqueada tras un fallo; recargar la pregunta permite elegir una válida.
  INVALID_ANSWER: 'recuperar-partida',
  QUESTION_OUT_OF_ORDER: 'recuperar-partida',
  QUESTION_ALREADY_ANSWERED: 'recuperar-partida',
  GAME_ALREADY_COMPLETED: 'ver-resultado',
  // Repetir una petición mal formada (por ejemplo /game/abc) vuelve a fallar igual.
  INVALID_REQUEST: 'volver-inicio',
  GAME_NOT_FOUND: 'volver-inicio',
  GAME_EXPIRED: 'volver-inicio',
});

/**
 * Los códigos sin una acción propia (almacenamiento, red, formato) permiten reintentar.
 *
 * @param {{ codigo?: string }} error
 * @returns {AccionError}
 */
export function accionParaError(error) {
  return ACCIONES[error?.codigo] ?? 'reintentar';
}
