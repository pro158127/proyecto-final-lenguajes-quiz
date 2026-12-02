'use client';

import { useEffect, useRef, useState } from 'react';
import { leerUltimoAlias } from '../src/client/almacen-alias.js';
import { useNuevaPartida } from '../src/client/ganchos/use-nueva-partida.js';
import { cargarClasificacion } from '../src/client/logica/clasificacion.js';
import { repositorioPartidas } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import Boton from './Boton.js';
import FilaClasificacion from './FilaClasificacion.js';
import estilos from './PantallaClasificacion.module.css';

export default function PantallaClasificacion() {
  const [estado, setEstado] = useState({ fase: 'cargando' });
  const [intento, setIntento] = useState(0);
  const [alias, setAlias] = useState(null);
  const { crear, creando, fallo } = useNuevaPartida();
  const titulo = useRef(null);

  // Al terminar de cargar (o fallar), el foco vuelve a un punto conocido.
  useEffect(() => {
    if (estado.fase !== 'cargando') titulo.current.focus();
  }, [estado.fase]);

  useEffect(() => setAlias(leerUltimoAlias()), []);

  useEffect(() => {
    let vigente = true;
    setEstado({ fase: 'cargando' }); // No se muestra una lista anterior como si fuera actual.
    cargarClasificacion(repositorioPartidas).then((nuevo) => vigente && setEstado(nuevo));
    return () => { vigente = false; };
  }, [intento]);

  const textoRepetir = creando ? textos.inicio.creando
    : fallo ? textos.comunes.reintentar
    : textos.resultado.jugarDeNuevo;

  return (
    <main className={estilos.clasificacion}>
      <div>
        <h1 className={estilos.titulo} ref={titulo} tabIndex={-1}>{textos.clasificacion.titulo}</h1>
        <p className={estilos.descripcion}>{textos.clasificacion.descripcion}</p>
      </div>

      {estado.fase === 'cargando' && <p role="status">{textos.clasificacion.cargando}</p>}

      {estado.fase === 'error' && (
        <div className={estilos.error}>
          <p role="alert">{textos.clasificacion.noDisponible}. {estado.mensaje}</p>
          <Boton onClick={() => setIntento((numero) => numero + 1)}>{textos.comunes.reintentar}</Boton>
        </div>
      )}

      {estado.fase === 'vacia' && <p className={estilos.vacia} role="status">{textos.clasificacion.vacia}</p>}

      {estado.fase === 'lista' && (
        <ol className={estilos.lista}>
          {estado.filas.map((fila) => <FilaClasificacion key={fila.rank} fila={fila} />)}
        </ol>
      )}

      {fallo && <p className={estilos.fallo} role="alert">{fallo}</p>}
      <div className={estilos.acciones}>
        {alias ? (
          <>
            <Boton variante="secundario" onClick={() => crear(alias)} aria-disabled={creando}>{textoRepetir}</Boton>
            <Boton variante="enlace" href="/">{textos.comunes.volverInicio}</Boton>
          </>
        ) : (
          // Sin un alias recordado, se juega pasando por el inicio.
          <Boton variante="secundario" href="/">{textos.clasificacion.jugar}</Boton>
        )}
      </div>
    </main>
  );
}
