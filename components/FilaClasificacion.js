import { formatearFecha } from '../src/client/logica/clasificacion.js';
import { textos } from '../src/client/textos.js';
import Avatar from './Avatar.js';
import estilos from './FilaClasificacion.module.css';

const PODIO = { 1: 'primero', 2: 'segundo', 3: 'tercero' };

/** @param {{ fila: import('../src/client/tipos.js').FilaClasificacion }} propiedades */
export default function FilaClasificacion({ fila }) {
  const fecha = formatearFecha(fila.finishedAt);

  return (
    <li className={estilos.fila}>
      <span className={`${estilos.posicion} ${estilos[PODIO[fila.rank]] ?? ''}`}>
        <span className="solo-lectores">{textos.clasificacion.posicion(fila.rank)}</span>
        <span aria-hidden="true">{fila.rank}</span>
      </span>
      <Avatar idAvatar={fila.avatarId} tamano="fila" />
      <span className={estilos.datos}>
        <span className={estilos.alias}>{fila.alias}</span>
        <span className={estilos.detalle}>
          {textos.clasificacion.detalle(fila.correctCount, fila.incorrectCount)}
          {fecha && ` · ${fecha}`}
        </span>
      </span>
      <span className={estilos.marcador}>
        <span className={estilos.puntaje}>{fila.score}</span>
        <span className={estilos.detalle}> {textos.clasificacion.puntos}</span>
      </span>
    </li>
  );
}
