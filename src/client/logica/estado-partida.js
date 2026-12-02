/**
 * Reductor de la pantalla de partida. Es una función pura: recibe el estado y una acción
 * y devuelve el estado nuevo. No pide datos, no puntúa y no decide cuál es la correcta:
 * esa información solo entra con la respuesta del servidor, después de confirmar.
 *
 * Fases:
 *   cargando ─► respondiendo ─(confirmar)─► respondiendo [enviando]
 *                    ▲                          │
 *                    └──(continuar)── retroalimentacion ──(continuar en la décima)──► terminada
 *   Desde cargando también se llega a terminada o a error.
 *
 * Si un envío falla, la opción queda bloqueada: el servidor pudo haberla aceptado, así que
 * "Reintentar" reenvía la misma y recibe la respuesta original.
 */
import { CODIGOS_CLIENTE } from '../api/error-api.js';
import { textos } from '../textos.js';
import { accionParaError } from './acciones-error.js';

/** @typedef {{ mensaje: string, accion: import('./acciones-error.js').AccionError | 'elegir-opcion' }} Fallo */

/**
 * @typedef {{ fase: 'cargando' }
 *   | { fase: 'respondiendo', pregunta: import('../tipos.js').Pregunta,
 *       seleccion: import('../tipos.js').IdOpcion | null, enviando: boolean, fallo: Fallo | null,
 *       bloqueada: boolean }
 *   | { fase: 'retroalimentacion', pregunta: import('../tipos.js').Pregunta,
 *       seleccion: import('../tipos.js').IdOpcion, esCorrecta: boolean,
 *       idCorrecta: import('../tipos.js').IdOpcion,
 *       siguiente: import('../tipos.js').Pregunta | null,
 *       resultado: import('../tipos.js').Resultado | null }
 *   | { fase: 'terminada', resultado: import('../tipos.js').Resultado | null }
 *   | { fase: 'error', mensaje: string, accion: import('./acciones-error.js').AccionError }
 * } EstadoPartidaPantalla
 */

/**
 * @typedef {{ tipo: 'cargar' }
 *   | { tipo: 'partida-recibida', partida: import('../tipos.js').EstadoDePartida }
 *   | { tipo: 'fallo', error: { codigo?: string, message: string } }
 *   | { tipo: 'seleccionar', idOpcion: string }
 *   | { tipo: 'confirmar' }
 *   | { tipo: 'respuesta-recibida', respuesta: import('../tipos.js').Retroalimentacion }
 *   | { tipo: 'envio-fallido', error: { codigo?: string, message: string } }
 *   | { tipo: 'continuar' }
 * } AccionPartida
 */

/** @type {EstadoPartidaPantalla} */
export const estadoInicial = Object.freeze({ fase: 'cargando' });

const errorDeFormato = () => ({
  codigo: CODIGOS_CLIENTE.RESPUESTA_INVALIDA,
  message: textos.errores.respuestaInvalida,
});

function estadoDeError(error) {
  return { fase: 'error', mensaje: error.message, accion: accionParaError(error) };
}

function estadoRespondiendo(pregunta) {
  return { fase: 'respondiendo', pregunta, seleccion: null, enviando: false, fallo: null, bloqueada: false };
}

function estadoDePartida(partida) {
  if (partida.status === 'COMPLETED') {
    return { fase: 'terminada', resultado: partida.result ?? null };
  }
  if (partida.status === 'IN_PROGRESS' && partida.question?.options) {
    return estadoRespondiendo(partida.question);
  }
  return estadoDeError(errorDeFormato());
}

function conEnvioFallido(estado, error) {
  const fallo = { mensaje: error.message, accion: accionParaError(error) };
  return { ...estado, enviando: false, bloqueada: true, fallo };
}

/** La respuesta debe ser de la pregunta enviada y traer con qué continuar. */
function esRespuestaValida(respuesta, pregunta) {
  if (respuesta.acceptedQuestionId !== pregunta.id) return false;
  if (typeof respuesta.isCorrect !== 'boolean' || !respuesta.correctOptionId) return false;
  return respuesta.status === 'COMPLETED' ? Boolean(respuesta.result) : Boolean(respuesta.nextQuestion?.options);
}

function estadoConRespuesta(estado, respuesta) {
  if (!esRespuestaValida(respuesta, estado.pregunta)) {
    return conEnvioFallido(estado, errorDeFormato());
  }
  return {
    fase: 'retroalimentacion',
    pregunta: estado.pregunta,
    seleccion: estado.seleccion,
    esCorrecta: respuesta.isCorrect,
    idCorrecta: respuesta.correctOptionId,
    siguiente: respuesta.status === 'COMPLETED' ? null : respuesta.nextQuestion,
    resultado: respuesta.result ?? null,
  };
}

/**
 * @param {EstadoPartidaPantalla} estado
 * @param {AccionPartida} accion
 * @returns {EstadoPartidaPantalla} El mismo objeto si la acción no corresponde a la fase.
 */
export function reducirPartida(estado, accion) {
  // Mientras se envía, solo puede llegar la contestación del servidor.
  const puedeEditar = estado.fase === 'respondiendo' && !estado.enviando;
  const esperaRespuesta = estado.fase === 'respondiendo' && estado.enviando;

  switch (accion.tipo) {
    case 'cargar':
      return estadoInicial;
    case 'partida-recibida':
      return estadoDePartida(accion.partida);
    case 'fallo':
      return estadoDeError(accion.error);
    case 'seleccionar': {
      const existe = puedeEditar && !estado.bloqueada
        && estado.pregunta.options.some((opcion) => opcion.id === accion.idOpcion);
      return existe ? { ...estado, seleccion: accion.idOpcion, fallo: null } : estado;
    }
    case 'confirmar':
      if (!puedeEditar) return estado;
      if (!estado.seleccion) {
        return { ...estado, fallo: { mensaje: textos.partida.sinSeleccion, accion: 'elegir-opcion' } };
      }
      return { ...estado, enviando: true, fallo: null };
    case 'respuesta-recibida':
      return esperaRespuesta ? estadoConRespuesta(estado, accion.respuesta) : estado;
    case 'envio-fallido':
      return esperaRespuesta ? conEnvioFallido(estado, accion.error) : estado;
    case 'continuar':
      if (estado.fase !== 'retroalimentacion') return estado;
      return estado.siguiente
        ? estadoRespondiendo(estado.siguiente)
        : { fase: 'terminada', resultado: estado.resultado };
    default:
      return estado;
  }
}

/**
 * Cómo se pinta una opción. Antes de la retroalimentación todas son "normal".
 *
 * @param {EstadoPartidaPantalla} estado
 * @param {string} idOpcion
 * @returns {'normal' | 'correcta' | 'incorrecta'}
 */
export function marcaDeOpcion(estado, idOpcion) {
  if (estado.fase !== 'retroalimentacion') return 'normal';
  if (idOpcion === estado.idCorrecta) return 'correcta';
  return idOpcion === estado.seleccion && !estado.esCorrecta ? 'incorrecta' : 'normal';
}
