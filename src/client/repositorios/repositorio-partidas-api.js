import { CODIGOS_CLIENTE, ErrorApi } from '../api/error-api.js';
import { textos } from '../textos.js';

/**
 * Operaciones que las pantallas pueden hacer con las partidas.
 * Cualquier otra implementación debe ofrecer estas mismas cuatro funciones.
 *
 * @typedef {object} RepositorioPartidas
 * @property {(alias: string) => Promise<import('../tipos.js').PartidaCreada>} iniciar
 * @property {(idPartida: string) => Promise<import('../tipos.js').EstadoDePartida>} obtener
 * @property {(idPartida: string, idPregunta: string, idOpcion: import('../tipos.js').IdOpcion)
 *   => Promise<import('../tipos.js').Retroalimentacion>} responder
 * @property {(limite?: number) => Promise<import('../tipos.js').Clasificacion>} obtenerClasificacion
 */

/**
 * Implementación que usa la API HTTP. No calcula puntajes ni decide aciertos.
 *
 * @param {ReturnType<typeof import('../api/cliente-api.js').crearClienteApi>} pedir
 * @returns {RepositorioPartidas}
 */
export function crearRepositorioPartidasApi(pedir) {
  const rutaPartida = (idPartida) => `/games/${encodeURIComponent(idPartida)}`;

  return {
    iniciar(alias) {
      return pedir('/games', { metodo: 'POST', cuerpo: { alias } });
    },

    obtener(idPartida) {
      return pedir(rutaPartida(idPartida));
    },

    responder(idPartida, idPregunta, idOpcion) {
      return pedir(`${rutaPartida(idPartida)}/answers`, {
        metodo: 'POST',
        cuerpo: { questionId: idPregunta, selectedOptionId: idOpcion },
      });
    },

    async obtenerClasificacion(limite = 5) {
      const datos = await pedir(`/leaderboard?limit=${limite}`);
      // Una respuesta sin lista no debe verse como "todavía no hay partidas".
      if (!Array.isArray(datos.items)) {
        throw new ErrorApi(CODIGOS_CLIENTE.RESPUESTA_INVALIDA, textos.errores.respuestaInvalida);
      }
      return datos;
    },
  };
}
