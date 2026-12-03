import Image from 'next/image';
import estilos from './Frontino.module.css';

// La imagen mide 256 px: estos lados son reducciones exactas, que conservan el pixel art.
const LADOS = Object.freeze({ burbuja: 64, grande: 128 });

/**
 * La mascota de la aplicación. Por defecto es decorativa (alt vacío), porque el texto que
 * la acompaña ya dice todo; pasa `alt` solo si la imagen comunica algo más.
 *
 * @param {{ tamano?: 'burbuja' | 'grande', alt?: string }} propiedades
 */
export default function Frontino({ tamano = 'grande', alt = '' }) {
  return (
    <Image
      className={`${estilos.frontino} ${estilos[tamano]}`}
      src="/imagenes/frontino.webp"
      width={LADOS[tamano]}
      height={LADOS[tamano]}
      alt={alt}
      // Se sirve el archivo tal cual: reoptimizarlo difuminaría el pixel art.
      unoptimized
      loading="eager"
    />
  );
}
