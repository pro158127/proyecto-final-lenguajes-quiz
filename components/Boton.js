import Link from 'next/link';
import estilos from './Boton.module.css';

/** @typedef {'primario' | 'secundario' | 'amarillo' | 'neutro' | 'enlace'} VarianteBoton */

/**
 * Botón de la aplicación. Si recibe `href` navega como enlace; si no, es un <button>.
 *
 * @param {object} propiedades
 * @param {VarianteBoton} [propiedades.variante]
 * @param {boolean} [propiedades.anchoCompleto] Ocupa todo el ancho disponible.
 * @param {string} [propiedades.href] Ruta de destino.
 * @param {'button' | 'submit' | 'reset'} [propiedades.type] Solo para <button>.
 * @param {import('react').ReactNode} propiedades.children
 */
export default function Boton({
  variante = 'primario',
  anchoCompleto = false,
  href,
  type = 'button',
  children,
  ...resto
}) {
  const clases = [estilos.boton, estilos[variante], anchoCompleto && estilos.anchoCompleto]
    .filter(Boolean)
    .join(' ');

  if (href) {
    return (
      <Link className={clases} href={href} {...resto}>
        {children}
      </Link>
    );
  }

  return (
    <button className={clases} type={type} {...resto}>
      {children}
    </button>
  );
}
