'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { guardarAlias } from '../almacen-alias.js';
import { iniciarPartida } from '../logica/inicio-partida.js';
import { repositorioPartidas } from '../repositorios/index.js';

/**
 * "Jugar de nuevo" desde el resultado o la clasificación: crea una partida y navega a ella.
 *
 * @returns {{ crear: (alias: string) => Promise<void>, creando: boolean, fallo: string | null }}
 */
export function useNuevaPartida() {
  const router = useRouter();
  const enCurso = useRef(false); // Bloquea un segundo clic antes de que React repinte.
  const [creando, setCreando] = useState(false);
  const [fallo, setFallo] = useState(null);

  async function crear(alias) {
    if (enCurso.current) return;
    enCurso.current = true;
    setCreando(true);
    setFallo(null);

    const nueva = await iniciarPartida(alias, repositorioPartidas);
    if (nueva.ok) {
      guardarAlias(nueva.idPartida, nueva.alias);
      router.push(`/game/${nueva.idPartida}`);
      return; // Sigue bloqueado mientras cambia la pantalla.
    }
    enCurso.current = false;
    setCreando(false);
    setFallo(nueva.mensaje);
  }

  return { crear, creando, fallo };
}
