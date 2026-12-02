'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { leerAlias } from '../src/client/almacen-alias.js';
import { estadoInicial, reducirPartida } from '../src/client/logica/estado-partida.js';
import { repositorioPartidas } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import ErrorPantalla from './ErrorPantalla.js';
import VistaPregunta from './VistaPregunta.js';

/** @param {{ idPartida: string }} propiedades */
export default function PantallaPartida({ idPartida }) {
  const router = useRouter();
  const [estado, despachar] = useReducer(reducirPartida, estadoInicial);
  const [intento, setIntento] = useState(0);
  const [alias, setAlias] = useState(null);
  const envioEnCurso = useRef(false); // Bloquea un segundo clic antes de que React repinte.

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

  // Una partida terminada se muestra en su propia ruta. Se reemplaza la entrada del historial
  // para que "atrás" no devuelva a una partida que ya no admite respuestas.
  useEffect(() => {
    if (estado.fase === 'terminada') router.replace(`/result/${idPartida}`);
  }, [estado.fase, idPartida, router]);

  const recuperar = () => setIntento((numero) => numero + 1);
  const seleccionar = useCallback((idOpcion) => despachar({ tipo: 'seleccionar', idOpcion }), []);

  async function confirmar() {
    if (estado.fase !== 'respondiendo' || envioEnCurso.current) return;
    despachar({ tipo: 'confirmar' });
    if (!estado.seleccion) return; // El reductor ya dejó el aviso.

    envioEnCurso.current = true;
    try {
      const respuesta = await repositorioPartidas.responder(idPartida, estado.pregunta.id, estado.seleccion);
      despachar({ tipo: 'respuesta-recibida', respuesta });
    } catch (error) {
      despachar({ tipo: 'envio-fallido', error });
    } finally {
      envioEnCurso.current = false;
    }
  }

  if (estado.fase === 'cargando' || estado.fase === 'terminada') {
    return (
      <main className="contenedor">
        <p role="status">
          {estado.fase === 'cargando' ? textos.partida.cargando : textos.resultado.cargando}
        </p>
      </main>
    );
  }

  if (estado.fase === 'error') {
    return (
      <ErrorPantalla
        titulo={textos.partida.noDisponible}
        mensaje={estado.mensaje}
        accion={estado.accion}
        alReintentar={recuperar}
      />
    );
  }

  return (
    <VistaPregunta
      estado={estado}
      alias={alias}
      alSeleccionar={seleccionar}
      alConfirmar={confirmar}
      alContinuar={() => despachar({ tipo: 'continuar' })}
      alRecuperar={recuperar}
    />
  );
}
