'use client';

import { useEffect, useRef } from 'react';
import { marcaDeOpcion } from '../src/client/logica/estado-partida.js';
import { fraseFrontino } from '../src/client/logica/frase-frontino.js';
import { textos } from '../src/client/textos.js';
import BarraProgreso from './BarraProgreso.js';
import Boton from './Boton.js';
import BurbujaFrontino from './BurbujaFrontino.js';
import OpcionRespuesta from './OpcionRespuesta.js';
import estilos from './PantallaPartida.module.css';

/**
 * La pregunta, mientras se responde y mientras se muestra la retroalimentación.
 * Solo pinta el estado y avisa de lo que hace el jugador; las reglas están en el reductor.
 *
 * @param {object} propiedades
 * @param {import('../src/client/logica/estado-partida.js').EstadoPartidaPantalla} propiedades.estado
 * @param {string | null} propiedades.alias
 * @param {(idOpcion: string) => void} propiedades.alSeleccionar
 * @param {() => void} propiedades.alConfirmar
 * @param {() => void} propiedades.alContinuar
 * @param {() => void} propiedades.alRecuperar
 */
export default function VistaPregunta({ estado, alias, alSeleccionar, alConfirmar, alContinuar, alRecuperar }) {
  const { pregunta, seleccion, fallo = null, enviando = false, bloqueada = false } = estado;
  const respondida = estado.fase === 'retroalimentacion';

  const formulario = useRef(null);
  const enunciado = useRef(null);
  const botonPrincipal = useRef(null);
  const mensajeFallo = useRef(null);

  // Con cada pregunta, el teclado y el lector de pantalla empiezan en el enunciado.
  useEffect(() => enunciado.current.focus(), [pregunta.id]);

  // El foco va adonde está el siguiente paso.
  useEffect(() => {
    if (fallo?.accion === 'elegir-opcion') formulario.current.querySelector('input').focus();
    // Si la acción es un enlace (sin botón al que enfocar), el foco va al mensaje.
    else if (respondida || fallo) (botonPrincipal.current ?? mensajeFallo.current)?.focus();
  }, [respondida, fallo]);

  function enviar(evento) {
    evento.preventDefault();
    if (!respondida) alConfirmar();
  }

  function accionPrincipal() {
    if (respondida) {
      // key distinta para que React no reutilice el botón de enviar y reenvíe el formulario.
      return (
        <Boton key="continuar" ref={botonPrincipal} onClick={alContinuar}>
          {estado.siguiente ? textos.partida.siguiente : textos.partida.verResultado}
        </Boton>
      );
    }
    if (fallo?.accion === 'volver-inicio') {
      return <Boton key="inicio" variante="secundario" href="/">{textos.comunes.volverInicio}</Boton>;
    }
    if (fallo?.accion === 'recuperar-partida' || fallo?.accion === 'ver-resultado') {
      // Al recargar una partida terminada, la pantalla pasa sola al resultado.
      const rotulo = fallo.accion === 'ver-resultado' ? textos.partida.verResultado : textos.partida.actualizar;
      return <Boton key="recuperar" ref={botonPrincipal} onClick={alRecuperar}>{rotulo}</Boton>;
    }
    const texto = enviando ? textos.partida.enviando
      : fallo?.accion === 'reintentar' ? textos.comunes.reintentar
      : textos.partida.confirmar;
    return <Boton key="confirmar" ref={botonPrincipal} type="submit" variante="amarillo" disabled={enviando}>{texto}</Boton>;
  }

  return (
    <main className={estilos.partida}>
      <div className={estilos.encabezado}>
        <p className={estilos.alias}>{alias}</p>
        <p className={estilos.avance}>{textos.partida.avance(pregunta.position, pregunta.total)}</p>
      </div>
      <BarraProgreso posicion={pregunta.position} total={pregunta.total} />
      <div className={estilos.tarjeta}>
        <h1 className={estilos.enunciado} id="enunciado" ref={enunciado} tabIndex={-1}>{pregunta.prompt}</h1>
      </div>

      <form className={estilos.formulario} ref={formulario} onSubmit={enviar} noValidate>
        <fieldset className={estilos.opciones} aria-describedby="enunciado" disabled={enviando || respondida || bloqueada}>
          <legend className="solo-lectores">{textos.partida.leyendaOpciones}</legend>
          {pregunta.options.map((opcion) => (
            <OpcionRespuesta
              key={`${pregunta.id}-${opcion.id}`}
              nombre={pregunta.id}
              opcion={opcion}
              seleccionada={seleccion === opcion.id}
              marca={marcaDeOpcion(estado, opcion.id)}
              alSeleccionar={alSeleccionar}
            />
          ))}
        </fieldset>

        {/* La región existe desde antes para que el lector de pantalla anuncie lo que llegue. */}
        <div role="status">
          {respondida && (
            <p className={estado.esCorrecta ? estilos.acierto : estilos.error}>
              <span aria-hidden="true">{estado.esCorrecta ? '✓ ' : '✗ '}</span>
              {estado.esCorrecta ? textos.partida.acierto : textos.partida.fallo(estado.idCorrecta)}
            </p>
          )}
        </div>
        {/* Acompaña a la retroalimentación; queda fuera de la región anunciada para no repetirla. */}
        {respondida && (
          <BurbujaFrontino mensaje={fraseFrontino(estado.esCorrecta, !estado.siguiente)} />
        )}
        {fallo && <p className={estilos.error} role="alert" ref={mensajeFallo} tabIndex={-1}>{fallo.mensaje}</p>}

        <div className={estilos.acciones}>{accionPrincipal()}</div>
      </form>
    </main>
  );
}
