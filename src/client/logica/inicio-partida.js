import { normalizeAlias } from '../../domain/validation.js';

/**
 * @typedef {{ ok: true, idPartida: string, alias: string }
 *   | { ok: false, campo: 'alias' | null, mensaje: string }} ResultadoInicio
 * `campo` indica si el error se corrige en el alias; si es null, solo cabe reintentar.
 */

/**
 * Valida el alias y crea la partida (RF1). La regla del alias es la misma del dominio,
 * así la interfaz y el servidor nunca discrepan.
 *
 * @param {string} entrada Texto escrito por el jugador.
 * @param {Pick<import('../repositorios/repositorio-partidas-api.js').RepositorioPartidas, 'iniciar'>} repositorio
 * @returns {Promise<ResultadoInicio>}
 */
export async function iniciarPartida(entrada, repositorio) {
  let alias;
  try {
    alias = normalizeAlias(entrada);
  } catch (error) {
    return { ok: false, campo: 'alias', mensaje: error.message };
  }

  try {
    const partida = await repositorio.iniciar(alias);
    return { ok: true, idPartida: partida.gameId, alias };
  } catch (error) {
    return { ok: false, campo: error.codigo === 'INVALID_ALIAS' ? 'alias' : null, mensaje: error.message };
  }
}
