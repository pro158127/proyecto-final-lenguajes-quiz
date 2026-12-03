import Image from 'next/image';
import { rutaAvatar } from '../src/client/logica/avatares.js';
import estilos from './Avatar.module.css';

// Las imágenes miden 128 px: estos lados son reducciones exactas, que conservan el pixel art.
const LADOS = Object.freeze({ selector: 64, fila: 32 });

/**
 * Foto de perfil. Es decorativa (alt vacío): donde aparece, el nombre ya está escrito.
 *
 * @param {{ idAvatar: string, tamano?: 'selector' | 'fila' }} propiedades
 */
export default function Avatar({ idAvatar, tamano = 'selector' }) {
  const ruta = rutaAvatar(idAvatar);
  if (!ruta) return null; // Un identificador fuera de la lista no pinta ninguna imagen.

  return (
    <Image
      className={estilos.avatar}
      src={ruta}
      width={LADOS[tamano]}
      height={LADOS[tamano]}
      alt=""
      unoptimized
    />
  );
}
