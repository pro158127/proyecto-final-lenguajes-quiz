/**
 * La API no devuelve el alias mientras la partida está en curso, así que se recuerda en el
 * navegador. Es solo para mostrarlo: si el almacenamiento falla, el juego sigue sin él.
 */
const clave = (idPartida) => `alias:${idPartida}`;

export function guardarAlias(idPartida, alias) {
  try {
    sessionStorage.setItem(clave(idPartida), alias);
  } catch {
    // Almacenamiento bloqueado o lleno.
  }
}

/** @returns {string | null} */
export function leerAlias(idPartida) {
  try {
    return sessionStorage.getItem(clave(idPartida));
  } catch {
    return null;
  }
}
