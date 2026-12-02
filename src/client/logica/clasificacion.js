import { textos } from '../textos.js';

const LIMITE = 5;

/**
 * @typedef {{ fase: 'lista', filas: import('../tipos.js').FilaClasificacion[] }
 *   | { fase: 'vacia' }
 *   | { fase: 'error', mensaje: string }
 * } EstadoClasificacion
 */

const esFilaCompleta = (fila) => Boolean(fila?.alias)
  && [fila.rank, fila.score, fila.correctCount, fila.incorrectCount].every(Number.isInteger);

/**
 * Lee el top cinco (RF6). Las filas se entregan tal como llegan: el orden, el desempate y
 * la posición los decide el servidor. Un fallo nunca se convierte en una lista vacía.
 *
 * @param {Pick<import('../repositorios/repositorio-partidas-api.js').RepositorioPartidas,
 *   'obtenerClasificacion'>} repositorio
 * @returns {Promise<EstadoClasificacion>}
 */
export async function cargarClasificacion(repositorio) {
  try {
    const { items } = await repositorio.obtenerClasificacion(LIMITE);
    if (!items.every(esFilaCompleta)) {
      return { fase: 'error', mensaje: textos.errores.respuestaInvalida };
    }
    return items.length === 0 ? { fase: 'vacia' } : { fase: 'lista', filas: items };
  } catch (error) {
    return { fase: 'error', mensaje: error.message };
  }
}

/**
 * @param {string} fechaIso
 * @returns {string} Fecha corta en español, o texto vacío si no se puede interpretar.
 */
export function formatearFecha(fechaIso) {
  const fecha = new Date(fechaIso ?? '');
  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}
