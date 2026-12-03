import { IDS_AVATAR } from '../src/client/logica/avatares.js';
import { textos } from '../src/client/textos.js';
import Avatar from './Avatar.js';
import estilos from './SelectorAvatar.module.css';

/**
 * Selección de avatar con radios nativos dentro de un fieldset.
 *
 * @param {{ seleccionado: string, alSeleccionar: (idAvatar: string) => void, error?: string | null,
 *   ref?: import('react').Ref<HTMLFieldSetElement> }} propiedades
 */
export default function SelectorAvatar({ seleccionado, alSeleccionar, error, ref }) {
  return (
    <fieldset className={estilos.selector} ref={ref} aria-describedby={error ? 'avatar-error' : undefined}>
      <legend className={estilos.leyenda}>{textos.inicio.leyendaAvatar}</legend>
      <div className={estilos.lista}>
        {IDS_AVATAR.map((idAvatar) => (
          <label className={estilos.opcion} key={idAvatar}>
            <input
              className={estilos.radio}
              type="radio"
              name="avatar"
              value={idAvatar}
              checked={seleccionado === idAvatar}
              onChange={() => alSeleccionar(idAvatar)}
            />
            <span className={estilos.marco}><Avatar idAvatar={idAvatar} /></span>
            <span className={estilos.nombre}>{textos.avatares[idAvatar]}</span>
          </label>
        ))}
      </div>
      {error && <p className={estilos.error} id="avatar-error" role="alert">{error}</p>}
    </fieldset>
  );
}
