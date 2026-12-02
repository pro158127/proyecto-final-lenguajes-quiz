import test from 'node:test';
import assert from 'node:assert/strict';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { iniciarPartida } from '../../../src/client/logica/inicio-partida.js';

function repositorioFalso(iniciar = async () => ({ gameId: 'abc' })) {
  const llamadas = [];
  return { llamadas, iniciar: (alias) => { llamadas.push(alias); return iniciar(); } };
}

test('RF1: un alias vacío, de espacios, de 1 o de 21 caracteres no inicia partida', async () => {
  for (const entrada of ['', '   ', ' x ', 'a'.repeat(21)]) {
    const repositorio = repositorioFalso();
    const resultado = await iniciarPartida(entrada, repositorio);
    assert.deepEqual(resultado, { ok: false, campo: 'alias', mensaje: 'Escribe un alias de 2 a 20 caracteres.' });
    assert.equal(repositorio.llamadas.length, 0);
  }
});

test('RF1: el alias válido se recorta antes de enviarse', async () => {
  const repositorio = repositorioFalso();
  assert.deepEqual(await iniciarPartida('  Luna  ', repositorio), { ok: true, idPartida: 'abc', alias: 'Luna' });
  assert.deepEqual(repositorio.llamadas, ['Luna']);
});

test('un fallo al crear la partida no se informa como éxito', async () => {
  const repositorio = repositorioFalso(async () => {
    throw new ErrorApi('STORAGE_UNAVAILABLE', 'No fue posible acceder a los datos. Intenta de nuevo.', 503);
  });
  assert.deepEqual(await iniciarPartida('Luna', repositorio), {
    ok: false, campo: null, mensaje: 'No fue posible acceder a los datos. Intenta de nuevo.',
  });
});
