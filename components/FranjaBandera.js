import estilos from './FranjaBandera.module.css';

/** Franja decorativa con los colores de la bandera. */
export default function FranjaBandera() {
  return <div className={estilos.franja} aria-hidden="true" />;
}
