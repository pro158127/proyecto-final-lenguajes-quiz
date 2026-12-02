import estilos from './BarraProgreso.module.css';

/**
 * Barra decorativa: el avance ya se comunica con el texto "Pregunta X de Y".
 *
 * @param {{ posicion: number, total: number }} propiedades
 */
export default function BarraProgreso({ posicion, total }) {
  return (
    <div className={estilos.barra} aria-hidden="true">
      <div className={estilos.relleno} style={{ width: `${(posicion / total) * 100}%` }} />
    </div>
  );
}
