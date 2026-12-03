import { normalizeAlias } from '../../domain/validation.js';
import { AVATAR_PREDETERMINADO, esAvatarValido } from '../logica/avatares.js';

const CLAVE = 'sabe-a-colombia:perfil';

/** @typedef {{ alias: string, idAvatar: string }} Perfil Perfil local: no es una cuenta. */

/**
 * Guarda el perfil en el navegador. Si el almacenamiento falla o el dato está dañado, se
 * actúa como si no hubiera perfil: el juego funciona igual sin él.
 *
 * @param {() => Pick<Storage, 'getItem' | 'setItem'>} [obtenerAlmacen] Se reemplaza en las pruebas.
 */
export function crearRepositorioPerfil(obtenerAlmacen = () => globalThis.localStorage) {
  return {
    /** @returns {Perfil | null} */
    obtener() {
      try {
        const guardado = JSON.parse(obtenerAlmacen().getItem(CLAVE));
        return {
          alias: normalizeAlias(guardado?.alias),
          idAvatar: esAvatarValido(guardado.idAvatar) ? guardado.idAvatar : AVATAR_PREDETERMINADO,
        };
      } catch {
        return null;
      }
    },

    /**
     * @param {Perfil} perfil
     * @returns {boolean} Si quedó guardado.
     */
    guardar({ alias, idAvatar }) {
      try {
        obtenerAlmacen().setItem(CLAVE, JSON.stringify({ alias, idAvatar }));
        return true;
      } catch {
        return false;
      }
    },
  };
}
