'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { guardarAlias } from '../src/client/almacen-alias.js';
import { iniciarPartida } from '../src/client/logica/inicio-partida.js';
import { repositorioPartidas } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import Boton from './Boton.js';
import CampoTexto from './CampoTexto.js';
import estilos from './FormularioAlias.module.css';

export default function FormularioAlias() {
  const router = useRouter();
  const campo = useRef(null);
  const enviando = useRef(false); // Bloquea dobles envíos antes de que React repinte.
  const [alias, setAlias] = useState('');
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState(null);

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando.current) return;
    enviando.current = true;
    setCargando(true);
    setFallo(null);

    const resultado = await iniciarPartida(alias, repositorioPartidas);

    if (resultado.ok) {
      guardarAlias(resultado.idPartida, resultado.alias);
      router.push(`/game/${resultado.idPartida}`);
      return; // El botón sigue bloqueado mientras cambia la pantalla.
    }
    enviando.current = false;
    setCargando(false);
    setFallo(resultado);
    if (resultado.campo === 'alias') campo.current.focus();
  }

  const textoBoton = cargando ? textos.inicio.creando
    : fallo && !fallo.campo ? textos.comunes.reintentar
    : textos.inicio.iniciar;

  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <CampoTexto
        id="alias"
        ref={campo}
        etiqueta={textos.inicio.etiquetaAlias}
        ayuda={textos.inicio.ayudaAlias}
        error={fallo?.campo === 'alias' ? fallo.mensaje : null}
        value={alias}
        onChange={(evento) => setAlias(evento.target.value)}
        readOnly={cargando}
        autoComplete="nickname"
      />
      {fallo && !fallo.campo && <p className={estilos.aviso} role="alert">{fallo.mensaje}</p>}
      {/* aria-disabled conserva el foco; los dobles envíos los frena `enviando`. */}
      <Boton type="submit" anchoCompleto aria-disabled={cargando}>{textoBoton}</Boton>
    </form>
  );
}
