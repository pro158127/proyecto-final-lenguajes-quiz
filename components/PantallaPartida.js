'use client';

import { useCallback, useEffect, useReducer, useState } from 'react';
import { leerAlias } from '../src/client/almacen-alias.js';
import { estadoInicial, reducirPartida } from '../src/client/logica/estado-partida.js';
import { repositorioPartidas } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import BarraProgreso from './BarraProgreso.js';
import Boton from './Boton.js';
import OpcionRespuesta from './OpcionRespuesta.js';
import estilos from './PantallaPartida.module.css';

/** @param {{ idPartida: string }} propiedades */
export default function PantallaPartida({ idPartida }) {
  const [estado, despachar] = useReducer(reducirPartida, estadoInicial);
  const [intento, setIntento] = useState(0);
  const [alias, setAlias] = useState(null);

  // El almacenamiento solo existe en el navegador, así que se lee después del primer pintado.
  useEffect(() => setAlias(leerAlias(idPartida)), [idPartida]);

  useEffect(() => {
    let vigente = true; // Ignora respuestas que lleguen después de salir o reintentar.
    despachar({ tipo: 'cargar' });
    repositorioPartidas.obtener(idPartida).then(
      (partida) => vigente && despachar({ tipo: 'partida-recibida', partida }),
      (error) => vigente && despachar({ tipo: 'fallo', error }),
    );
    return () => { vigente = false; };
  }, [idPartida, intento]);

  const seleccionar = useCallback((idOpcion) => despachar({ tipo: 'seleccionar', idOpcion }), []);

  if (estado.fase === 'cargando') {
    return (
      <main className="contenedor">
        <p role="status">{textos.partida.cargando}</p>
      </main>
    );
  }

  if (estado.fase === 'error') {
    return (
      <main className="contenedor">
        <h1>{textos.partida.noDisponible}</h1>
        <p role="alert">{estado.mensaje}</p>
        {estado.accion !== 'volver-inicio' && (
          <Boton onClick={() => setIntento((numero) => numero + 1)}>{textos.comunes.reintentar}</Boton>
        )}
        <Boton variante="secundario" href="/">{textos.comunes.volverInicio}</Boton>
      </main>
    );
  }

  if (estado.fase === 'terminada') {
    return (
      <main className="contenedor">
        <h1>{textos.partida.terminada}</h1>
        <Boton variante="secundario" href="/">{textos.comunes.volverInicio}</Boton>
      </main>
    );
  }

  const { pregunta, seleccion } = estado;

  return (
    <main className={estilos.partida}>
      <div className={estilos.encabezado}>
        <p className={estilos.alias}>{alias}</p>
        <p className={estilos.avance}>{textos.partida.avance(pregunta.position, pregunta.total)}</p>
      </div>
      <BarraProgreso posicion={pregunta.position} total={pregunta.total} />
      <div className={estilos.tarjeta}>
        <h1 className={estilos.enunciado} id="enunciado">{pregunta.prompt}</h1>
      </div>
      <fieldset className={estilos.opciones} aria-describedby="enunciado">
        <legend className="solo-lectores">{textos.partida.leyendaOpciones}</legend>
        {pregunta.options.map((opcion) => (
          <OpcionRespuesta
            key={`${pregunta.id}-${opcion.id}`}
            nombre={pregunta.id}
            opcion={opcion}
            seleccionada={seleccion === opcion.id}
            alSeleccionar={seleccionar}
          />
        ))}
      </fieldset>
    </main>
  );
}
