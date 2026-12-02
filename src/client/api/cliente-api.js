import { textos } from '../textos.js';
import { CODIGOS_CLIENTE, ErrorApi } from './error-api.js';

const TIEMPO_MAXIMO_MS = 15000;

/**
 * Crea el único punto de la interfaz que hace peticiones HTTP.
 *
 * @param {object} [opciones]
 * @param {string} [opciones.urlBase] Prefijo de todas las rutas.
 * @param {typeof fetch} [opciones.solicitar] Se reemplaza en las pruebas.
 */
export function crearClienteApi({ urlBase = '/api', solicitar = (...args) => fetch(...args) } = {}) {
  /**
   * @param {string} ruta Ruta que sigue a la URL base, por ejemplo "/games".
   * @param {{ metodo?: 'GET' | 'POST', cuerpo?: object }} [opciones]
   * @returns {Promise<any>} Cuerpo JSON de una respuesta correcta.
   * @throws {ErrorApi}
   */
  return async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
    const cabeceras = { Accept: 'application/json' };
    if (cuerpo) cabeceras['Content-Type'] = 'application/json';

    let respuesta;
    try {
      respuesta = await solicitar(`${urlBase}${ruta}`, {
        method: metodo,
        headers: cabeceras,
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
        cache: 'no-store',
        // Sin límite de tiempo, un servidor colgado dejaría los botones bloqueados.
        signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
      });
    } catch {
      throw new ErrorApi(CODIGOS_CLIENTE.SIN_CONEXION, textos.errores.sinConexion);
    }

    let datos = null;
    try {
      datos = await respuesta.json();
    } catch {
      // Se trata abajo: una respuesta sin JSON nunca cuenta como éxito.
    }

    if (!respuesta.ok && datos?.error?.code && datos.error.message) {
      throw new ErrorApi(datos.error.code, datos.error.message, respuesta.status);
    }
    if (!respuesta.ok || !datos || typeof datos !== 'object') {
      throw new ErrorApi(CODIGOS_CLIENTE.RESPUESTA_INVALIDA, textos.errores.respuestaInvalida, respuesta.status);
    }
    return datos;
  };
}
