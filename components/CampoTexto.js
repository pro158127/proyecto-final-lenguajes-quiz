import estilos from './CampoTexto.module.css';

/**
 * Campo de texto con etiqueta visible, texto de ayuda y mensaje de error asociados.
 *
 * @param {object} propiedades
 * @param {string} propiedades.id
 * @param {string} propiedades.etiqueta
 * @param {string} [propiedades.ayuda]
 * @param {string | null} [propiedades.error]
 * @param {import('react').Ref<HTMLInputElement>} [propiedades.ref]
 */
export default function CampoTexto({ id, etiqueta, ayuda, error, ref, ...resto }) {
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const descripcion = [ayuda && idAyuda, error && idError].filter(Boolean).join(' ');

  return (
    <div className={estilos.campo}>
      <label className={estilos.etiqueta} htmlFor={id}>{etiqueta}</label>
      <input
        className={estilos.entrada}
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        aria-describedby={descripcion || undefined}
        {...resto}
      />
      {ayuda && <p className={estilos.ayuda} id={idAyuda}>{ayuda}</p>}
      {error && <p className={estilos.error} id={idError} role="alert">{error}</p>}
    </div>
  );
}
