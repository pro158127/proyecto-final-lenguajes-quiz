import estilos from './BurbujaFrontino.module.css';
import Frontino from './Frontino.js';

/** @param {{ mensaje: string }} propiedades Frase corta que "dice" Frontino. */
export default function BurbujaFrontino({ mensaje }) {
  return (
    <div className={estilos.contenedor}>
      <Frontino tamano="burbuja" />
      <p className={estilos.burbuja}>{mensaje}</p>
    </div>
  );
}
