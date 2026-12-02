import { textos } from '../src/client/textos.js';
import estilos from './OpcionRespuesta.module.css';

const ICONOS = { correcta: '✓', incorrecta: '✗' };

/**
 * Una opción: un radio nativo dentro de su etiqueta. El círculo del radio se oculta a la
 * vista y la letra hace de indicador, pero el teclado y los lectores usan el control real.
 *
 * @param {object} propiedades
 * @param {string} propiedades.nombre Agrupa los radios de una misma pregunta.
 * @param {import('../src/client/tipos.js').Opcion} propiedades.opcion
 * @param {boolean} propiedades.seleccionada
 * @param {'normal' | 'correcta' | 'incorrecta'} [propiedades.marca] Solo tras confirmar.
 * @param {(idOpcion: string) => void} propiedades.alSeleccionar
 */
export default function OpcionRespuesta({ nombre, opcion, seleccionada, marca = 'normal', alSeleccionar }) {
  return (
    <label className={`${estilos.opcion} ${estilos[marca] ?? ''}`}>
      <input
        className={estilos.radio}
        type="radio"
        name={nombre}
        value={opcion.id}
        checked={seleccionada}
        onChange={() => alSeleccionar(opcion.id)}
      />
      <span className={estilos.letra}>{opcion.id}</span>
      <span className={estilos.texto}>{opcion.label}</span>
      {marca !== 'normal' && (
        <>
          <span className={estilos.icono} aria-hidden="true">{ICONOS[marca]}</span>
          <span className="solo-lectores">{textos.partida.marcas[marca]}</span>
        </>
      )}
    </label>
  );
}
