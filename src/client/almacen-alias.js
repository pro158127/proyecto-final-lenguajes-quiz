/**
 * La API no devuelve el alias mientras la partida está en curso, así que se recuerda en el
 * navegador. Es solo para mostrarlo: si el almacenamiento falla, el juego sigue sin él.
 */
const clave = (idPartida) => `alias:${idPartida}`;
const CLAVE_ULTIMO = 'alias:ultimo'; // Para volver a jugar desde la clasificación.

export function guardarAlias(idPartida, alias) {
  try {
    sessionStorage.setItem(clave(idPartida), alias);
    sessionStorage.setItem(CLAVE_ULTIMO, alias);
  } catch {
    // Almacenamiento bloqueado o lleno.
  }
}

function leer(nombre) {
  try {
    return sessionStorage.getItem(nombre);
  } catch {
    return null;
  }
}

/** @returns {string | null} */
export const leerAlias = (idPartida) => leer(clave(idPartida));

/** @returns {string | null} */
export const leerUltimoAlias = () => leer(CLAVE_ULTIMO);
