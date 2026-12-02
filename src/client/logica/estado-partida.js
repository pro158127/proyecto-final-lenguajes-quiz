/**
 * Reductor de la pantalla de partida. Es una función pura: recibe el estado y una acción
 * y devuelve el estado nuevo. No pide datos, no puntúa y no conoce la respuesta correcta.
 */
import { CODIGOS_CLIENTE } from '../api/error-api.js';
import { textos } from '../textos.js';
import { accionParaError } from './acciones-error.js';

/**
 * @typedef {{ fase: 'cargando' }
 *   | { fase: 'respondiendo', pregunta: import('../tipos.js').Pregunta,
 *       seleccion: import('../tipos.js').IdOpcion | null }
 *   | { fase: 'terminada', resultado: import('../tipos.js').Resultado | null }
 *   | { fase: 'error', mensaje: string, accion: import('./acciones-error.js').AccionError }
 * } EstadoPartidaPantalla
 */

/**
 * @typedef {{ tipo: 'cargar' }
 *   | { tipo: 'partida-recibida', partida: import('../tipos.js').EstadoDePartida }
 *   | { tipo: 'fallo', error: { codigo?: string, message: string } }
 *   | { tipo: 'seleccionar', idOpcion: string }
 * } AccionPartida
 */

/** @type {EstadoPartidaPantalla} */
export const estadoInicial = Object.freeze({ fase: 'cargando' });

function estadoDeError(error) {
  return { fase: 'error', mensaje: error.message, accion: accionParaError(error) };
}

function estadoDePartida(partida) {
  if (partida.status === 'COMPLETED') {
    return { fase: 'terminada', resultado: partida.result ?? null };
  }
  if (partida.status === 'IN_PROGRESS' && partida.question?.options) {
    return { fase: 'respondiendo', pregunta: partida.question, seleccion: null };
  }
  return estadoDeError({
    codigo: CODIGOS_CLIENTE.RESPUESTA_INVALIDA,
    message: textos.errores.respuestaInvalida,
  });
}

/**
 * @param {EstadoPartidaPantalla} estado
 * @param {AccionPartida} accion
 * @returns {EstadoPartidaPantalla}
 */
export function reducirPartida(estado, accion) {
  switch (accion.tipo) {
    case 'cargar':
      return estadoInicial;
    case 'partida-recibida':
      return estadoDePartida(accion.partida);
    case 'fallo':
      return estadoDeError(accion.error);
    case 'seleccionar': {
      // Solo se puede marcar una opción de la pregunta vigente.
      const existe = estado.fase === 'respondiendo'
        && estado.pregunta.options.some((opcion) => opcion.id === accion.idOpcion);
      return existe ? { ...estado, seleccion: accion.idOpcion } : estado;
    }
    default:
      return estado;
  }
}
