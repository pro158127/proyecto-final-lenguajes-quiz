'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { guardarAlias, tomarAvisoAvatar } from '../src/client/almacen-alias.js';
import { AVATAR_PREDETERMINADO } from '../src/client/logica/avatares.js';
import { iniciarPartida } from '../src/client/logica/inicio-partida.js';
import { repositorioPartidas, repositorioPerfil } from '../src/client/repositorios/index.js';
import { textos } from '../src/client/textos.js';
import Boton from './Boton.js';
import CampoTexto from './CampoTexto.js';
import estilos from './FormularioAlias.module.css';
import SelectorAvatar from './SelectorAvatar.js';

export default function FormularioAlias() {
  const router = useRouter();
  const campo = useRef(null);
  const selector = useRef(null);
  const enviando = useRef(false); // Bloquea dobles envíos antes de que React repinte.
  const [alias, setAlias] = useState('');
  const [idAvatar, setIdAvatar] = useState(AVATAR_PREDETERMINADO);
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState(null);

  // El perfil vive en el navegador, así que se lee después del primer pintado.
  useEffect(() => {
    if (tomarAvisoAvatar()) setFallo({ campo: 'avatar', mensaje: textos.errores.avatarInvalido });
    const perfil = repositorioPerfil.obtener();
    if (!perfil) return;
    setAlias((escrito) => escrito || perfil.alias);
    setIdAvatar(perfil.idAvatar);
  }, []);

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando.current) return;
    enviando.current = true;
    setCargando(true);
    setFallo(null);

    const resultado = await iniciarPartida(alias, repositorioPartidas, idAvatar);

    if (resultado.ok) {
      guardarAlias(resultado.idPartida, resultado.alias);
      repositorioPerfil.guardar({ alias: resultado.alias, idAvatar });
      router.push(`/game/${resultado.idPartida}`);
      return; // El botón sigue bloqueado mientras cambia la pantalla.
    }
    enviando.current = false;
    setCargando(false);
    setFallo(resultado);
    if (resultado.campo === 'alias') campo.current.focus();
  }

  // Tras un avatar rechazado, el foco va a la selección para cambiarla.
  useEffect(() => {
    if (fallo?.campo === 'avatar') selector.current.querySelector('input:checked')?.focus();
  }, [fallo]);

  function escogerAvatar(nuevo) {
    setIdAvatar(nuevo);
    if (fallo?.campo === 'avatar') setFallo(null);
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
      <SelectorAvatar
        ref={selector}
        seleccionado={idAvatar}
        alSeleccionar={escogerAvatar}
        error={fallo?.campo === 'avatar' ? fallo.mensaje : null}
      />
      {fallo && !fallo.campo && <p className={estilos.aviso} role="alert">{fallo.mensaje}</p>}
      {/* aria-disabled conserva el foco; los dobles envíos los frena `enviando`. */}
      <Boton type="submit" anchoCompleto aria-disabled={cargando}>{textoBoton}</Boton>
    </form>
  );
}
