'use client';

import { useEffect, useRef, useState } from 'react';
import { useNuevaPartida } from '../src/client/ganchos/use-nueva-partida.js';
import { cargarResultado, mensajeSegunPuntaje } from '../src/client/logica/resultado.js';
import { repositorioPartidas } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import Boton from './Boton.js';
import ErrorPantalla from './ErrorPantalla.js';
import Frontino from './Frontino.js';
import estilos from './PantallaResultado.module.css';
import TarjetaEstadistica from './TarjetaEstadistica.js';

/** @param {{ idPartida: string }} propiedades */
export default function PantallaResultado({ idPartida }) {
  const [estado, setEstado] = useState({ fase: 'cargando' });
  const [intento, setIntento] = useState(0);
  const { crear, creando, fallo: falloAlRepetir } = useNuevaPartida();
  const titulo = useRef(null);

  useEffect(() => {
    let vigente = true;
    setEstado({ fase: 'cargando' });
    cargarResultado(idPartida, repositorioPartidas).then((nuevo) => vigente && setEstado(nuevo));
    return () => { vigente = false; };
  }, [idPartida, intento]);

  useEffect(() => {
    if (estado.fase === 'listo') titulo.current.focus();
  }, [estado.fase]);

  if (estado.fase === 'cargando') {
    return (
      <main className="contenedor">
        <p role="status">{textos.resultado.cargando}</p>
      </main>
    );
  }

  if (estado.fase === 'error') {
    return (
      <ErrorPantalla
        titulo={textos.resultado.noDisponible}
        mensaje={estado.mensaje}
        accion={estado.accion}
        alReintentar={() => setIntento((numero) => numero + 1)}
      />
    );
  }

  if (estado.fase === 'en-curso') {
    return (
      <main className="contenedor">
        <h1>{textos.resultado.enCurso}</h1>
        <Boton href={`/game/${idPartida}`}>{textos.resultado.continuar}</Boton>
        <Boton variante="secundario" href="/">{textos.comunes.volverInicio}</Boton>
      </main>
    );
  }

  const { resultado } = estado;
  const textoRepetir = creando ? textos.inicio.creando
    : falloAlRepetir ? textos.comunes.reintentar
    : textos.resultado.jugarDeNuevo;

  return (
    <main className={estilos.resultado}>
      <Frontino />
      <h1 className={estilos.titulo} ref={titulo} tabIndex={-1}>{mensajeSegunPuntaje(resultado.score)}</h1>
      <p className={estilos.alias}>{resultado.alias}</p>
      <p className={estilos.marcador}>
        <span>
          <span className={estilos.puntaje}>{resultado.score}</span>
          <span className={estilos.maximo}> / 100</span>
        </span>
        <span className={estilos.etiqueta}>{textos.resultado.puntajeFinal}</span>
      </p>
      <div className={estilos.estadisticas}>
        <TarjetaEstadistica valor={resultado.correctCount} etiqueta={textos.resultado.aciertos} tono="acierto" />
        <TarjetaEstadistica valor={resultado.incorrectCount} etiqueta={textos.resultado.errores} tono="error" />
      </div>
      <p className={estilos.guardada}>
        <span aria-hidden="true">✓ </span>{textos.resultado.guardada}
      </p>
      {falloAlRepetir && <p className={estilos.fallo} role="alert">{falloAlRepetir}</p>}
      <div className={estilos.acciones}>
        <Boton anchoCompleto href="/leaderboard">{textos.comunes.verClasificacion}</Boton>
        {/* RF7: otra partida con el mismo alias; las anteriores no se tocan. */}
        <Boton anchoCompleto variante="secundario" onClick={() => crear(resultado.alias)} aria-disabled={creando}>
          {textoRepetir}
        </Boton>
        <Boton variante="enlace" href="/">{textos.resultado.cambiarAlias}</Boton>
      </div>
    </main>
  );
}
