import { CODIGOS_CLIENTE } from '../api/error-api.js';
import { textos } from '../textos.js';
import { accionParaError } from './acciones-error.js';

/** Rangos de la frase final. Son de presentación y no cambian el resultado. */
export const PUNTAJE_ALTO = 70;
export const PUNTAJE_MEDIO = 40;

/**
 * @typedef {{ fase: 'listo', resultado: import('../tipos.js').Resultado }
 *   | { fase: 'en-curso' }
 *   | { fase: 'error', mensaje: string, accion: import('./acciones-error.js').AccionError }
 * } EstadoResultado
 */

/**
 * Pide al servidor el resultado guardado (RF4 y RF5). Solo se anuncia como guardado lo que
 * el servidor devuelve; el puntaje y los errores no se calculan aquí.
 *
 * @param {string} idPartida
 * @param {Pick<import('../repositorios/repositorio-partidas-api.js').RepositorioPartidas, 'obtener'>} repositorio
 * @returns {Promise<EstadoResultado>}
 */
export async function cargarResultado(idPartida, repositorio) {
  try {
    const partida = await repositorio.obtener(idPartida);
    if (partida.status === 'IN_PROGRESS') return { fase: 'en-curso' };
    if (partida.status === 'COMPLETED' && esResultadoCompleto(partida.result)) {
      return { fase: 'listo', resultado: partida.result };
    }
    return { fase: 'error', mensaje: textos.resultado.sinResultado, accion: accionParaError({
      codigo: CODIGOS_CLIENTE.RESPUESTA_INVALIDA,
    }) };
  } catch (error) {
    return { fase: 'error', mensaje: error.message, accion: accionParaError(error) };
  }
}

function esResultadoCompleto(resultado) {
  return Boolean(resultado?.alias)
    && [resultado.score, resultado.correctCount, resultado.incorrectCount].every(Number.isInteger);
}

/** @param {number} puntaje */
export function mensajeSegunPuntaje(puntaje) {
  if (puntaje >= PUNTAJE_ALTO) return textos.resultado.puntajeAlto;
  if (puntaje >= PUNTAJE_MEDIO) return textos.resultado.puntajeMedio;
  return textos.resultado.puntajeBajo;
}
