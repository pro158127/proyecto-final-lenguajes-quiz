import test from 'node:test';
import assert from 'node:assert/strict';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { cargarResultado, mensajeSegunPuntaje, PUNTAJE_ALTO, PUNTAJE_MEDIO } from '../../../src/client/logica/resultado.js';

const resultado = { id: 'r', alias: 'Luna', correctCount: 7, incorrectCount: 3, score: 70 };
const con = (obtener) => ({ obtener });

test('RF4: se muestra tal cual el resultado que devuelve el servidor', async () => {
  const estado = await cargarResultado('abc', con(async () => ({ status: 'COMPLETED', result: resultado })));
  assert.deepEqual(estado, { fase: 'listo', resultado });
});

test('una partida incompleta no se presenta como resultado', async () => {
  assert.deepEqual(await cargarResultado('abc', con(async () => ({ status: 'IN_PROGRESS' }))), { fase: 'en-curso' });
});

test('RF5: sin resultado guardado no se anuncia éxito', async () => {
  for (const result of [null, {}, { ...resultado, score: undefined }]) {
    const estado = await cargarResultado('abc', con(async () => ({ status: 'COMPLETED', result })));
    assert.equal(estado.fase, 'error');
    assert.equal(estado.accion, 'reintentar');
  }
});

test('un fallo de lectura conserva el mensaje del servidor', async () => {
  const estado = await cargarResultado('abc', con(async () => {
    throw new ErrorApi('GAME_NOT_FOUND', 'No se encontró la partida.', 404);
  }));
  assert.deepEqual(estado, { fase: 'error', mensaje: 'No se encontró la partida.', accion: 'volver-inicio' });
});

test('la frase final cambia justo en los límites de cada rango', () => {
  const bajo = mensajeSegunPuntaje(0);
  const medio = mensajeSegunPuntaje(PUNTAJE_MEDIO);
  const alto = mensajeSegunPuntaje(PUNTAJE_ALTO);
  assert.equal(new Set([bajo, medio, alto]).size, 3);
  assert.equal(mensajeSegunPuntaje(PUNTAJE_MEDIO - 10), bajo);
  assert.equal(mensajeSegunPuntaje(PUNTAJE_ALTO - 10), medio);
  assert.equal(mensajeSegunPuntaje(100), alto);

  // Límites exactos, escritos como números para que cambiar un umbral haga fallar la prueba.
  assert.equal(mensajeSegunPuntaje(39), bajo);
  assert.equal(mensajeSegunPuntaje(40), medio);
  assert.equal(mensajeSegunPuntaje(69), medio);
  assert.equal(mensajeSegunPuntaje(70), alto);
});
