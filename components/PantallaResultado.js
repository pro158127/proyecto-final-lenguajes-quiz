'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { guardarAlias } from '../src/client/almacen-alias.js';
import { iniciarPartida } from '../src/client/logica/inicio-partida.js';
import { cargarResultado, mensajeSegunPuntaje } from '../src/client/logica/resultado.js';
import { repositorioPartidas } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import Boton from './Boton.js';
import ErrorPantalla from './ErrorPantalla.js';
import estilos from './PantallaResultado.module.css';
import TarjetaEstadistica from './TarjetaEstadistica.js';

/** @param {{ idPartida: string }} propiedades */
export default function PantallaResultado({ idPartida }) {
  const router = useRouter();
  const [estado, setEstado] = useState({ fase: 'cargando' });
  const [intento, setIntento] = useState(0);
  const [creando, setCreando] = useState(false);
  const [falloAlRepetir, setFalloAlRepetir] = useState(null);
  const creacionEnCurso = useRef(false);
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

  /** RF7: crea otra partida con el mismo alias; las anteriores no se tocan. */
  async function jugarDeNuevo() {
    if (creacionEnCurso.current) return;
    creacionEnCurso.current = true;
    setCreando(true);
    setFalloAlRepetir(null);

    const nueva = await iniciarPartida(estado.resultado.alias, repositorioPartidas);
    if (nueva.ok) {
      guardarAlias(nueva.idPartida, nueva.alias);
      router.push(`/game/${nueva.idPartida}`);
      return;
    }
    creacionEnCurso.current = false;
    setCreando(false);
    setFalloAlRepetir(nueva.mensaje);
  }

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
        <Boton anchoCompleto onClick={jugarDeNuevo} disabled={creando}>{textoRepetir}</Boton>
        <Boton anchoCompleto variante="secundario" href="/">{textos.resultado.cambiarAlias}</Boton>
      </div>
    </main>
  );
}
