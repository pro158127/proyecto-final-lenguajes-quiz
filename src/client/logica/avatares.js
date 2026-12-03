/**
 * Lista blanca de avatares: cada identificador admitido por la API (docs/CONTRATOS_API.md)
 * con la ruta fija de su imagen. Las rutas nunca se arman con un valor recibido.
 */
export const RUTAS_AVATAR = Object.freeze({
  guacamaya: '/imagenes/avatares/guacamaya.webp',
  jaguar: '/imagenes/avatares/jaguar.webp',
  tucan: '/imagenes/avatares/tucan.webp',
  perezoso: '/imagenes/avatares/perezoso.webp',
  condor: '/imagenes/avatares/condor.webp',
});

export const IDS_AVATAR = Object.freeze(Object.keys(RUTAS_AVATAR));

export const AVATAR_PREDETERMINADO = IDS_AVATAR[0];

/** @param {unknown} idAvatar */
export const esAvatarValido = (idAvatar) => typeof idAvatar === 'string' && Object.hasOwn(RUTAS_AVATAR, idAvatar);

/**
 * @param {unknown} idAvatar
 * @returns {string | null} La ruta de la imagen, o null si el identificador no está en la lista.
 */
export const rutaAvatar = (idAvatar) => (esAvatarValido(idAvatar) ? RUTAS_AVATAR[idAvatar] : null);
