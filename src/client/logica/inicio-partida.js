import { normalizeAlias } from '../../domain/validation.js';
import { textos } from '../textos.js';
import { accionParaError } from './acciones-error.js';

/**
 * @typedef {{ ok: true, idPartida: string, alias: string }
 *   | { ok: false, campo: 'alias' | 'avatar' | null, mensaje: string }} ResultadoInicio
 * `campo` indica qué debe corregir el jugador en el inicio; si es null, solo cabe reintentar.
 */

/**
 * Valida el alias y crea la partida (RF1). La regla del alias es la misma del dominio,
 * así la interfaz y el servidor nunca discrepan.
 *
 * @param {string} entrada Texto escrito por el jugador.
 * @param {Pick<import('../repositorios/repositorio-partidas-api.js').RepositorioPartidas, 'iniciar'>} repositorio
 * @param {string} [idAvatar]
 * @returns {Promise<ResultadoInicio>}
 */
export async function iniciarPartida(entrada, repositorio, idAvatar) {
  let alias;
  try {
    alias = normalizeAlias(entrada);
  } catch (error) {
    return { ok: false, campo: 'alias', mensaje: error.message };
  }

  try {
    const partida = await repositorio.iniciar(alias, idAvatar);
    return { ok: true, idPartida: partida.gameId, alias };
  } catch (error) {
    const accion = accionParaError(error);
    if (accion === 'corregir-avatar') {
      return { ok: false, campo: 'avatar', mensaje: textos.errores.avatarInvalido };
    }
    return { ok: false, campo: accion === 'corregir-alias' ? 'alias' : null, mensaje: error.message };
  }
}
