import estilos from './TarjetaEstadistica.module.css';

/** @param {{ valor: number, etiqueta: string, tono: 'acierto' | 'error' }} propiedades */
export default function TarjetaEstadistica({ valor, etiqueta, tono }) {
  return (
    <p className={estilos.tarjeta}>
      <span className={`${estilos.valor} ${estilos[tono]}`}>{valor}</span>
      <span className={estilos.etiqueta}>{etiqueta}</span>
    </p>
  );
}
