import { useEffect, useRef } from 'react';
import { textos } from '../src/client/textos.js';
import Boton from './Boton.js';

/**
 * Pantalla completa para cuando no se pudo cargar lo pedido. Siempre deja volver al inicio
 * y ofrece reintentar salvo que repetir no sirva de nada.
 *
 * @param {object} propiedades
 * @param {string} propiedades.titulo
 * @param {string} propiedades.mensaje
 * @param {import('../src/client/logica/acciones-error.js').AccionError} propiedades.accion
 * @param {() => void} propiedades.alReintentar
 */
export default function ErrorPantalla({ titulo, mensaje, accion, alReintentar }) {
  const encabezado = useRef(null);
  // Sin esto el foco se pierde al reemplazar la pantalla anterior.
  useEffect(() => encabezado.current.focus(), []);

  return (
    <main className="contenedor">
      <h1 ref={encabezado} tabIndex={-1}>{titulo}</h1>
      <p role="alert">{mensaje}</p>
      {accion !== 'volver-inicio' && <Boton onClick={alReintentar}>{textos.comunes.reintentar}</Boton>}
      <Boton variante="secundario" href="/">{textos.comunes.volverInicio}</Boton>
    </main>
  );
}
