import test from 'node:test';
import assert from 'node:assert/strict';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { estadoInicial, reducirPartida } from '../../../src/client/logica/estado-partida.js';

const pregunta = {
  id: 'q-03', position: 3, total: 10, prompt: '¿?',
  options: ['A', 'B', 'C', 'D'].map((id) => ({ id, label: id })),
};

const recibir = (partida) => reducirPartida(estadoInicial, { tipo: 'partida-recibida', partida });
const respondiendo = () => recibir({ status: 'IN_PROGRESS', question: pregunta });

test('RF2: una partida en curso muestra la pregunta vigente sin nada marcado', () => {
  assert.deepEqual(respondiendo(), { fase: 'respondiendo', pregunta, seleccion: null });
});

test('seleccionar cambia la opción marcada y permite corregirla antes de confirmar', () => {
  const primera = reducirPartida(respondiendo(), { tipo: 'seleccionar', idOpcion: 'B' });
  const segunda = reducirPartida(primera, { tipo: 'seleccionar', idOpcion: 'D' });
  assert.equal(primera.seleccion, 'B');
  assert.equal(segunda.seleccion, 'D');
});

test('se ignora una opción inexistente o una selección fuera de turno', () => {
  const estado = respondiendo();
  assert.equal(reducirPartida(estado, { tipo: 'seleccionar', idOpcion: 'X' }), estado);
  assert.equal(reducirPartida(estadoInicial, { tipo: 'seleccionar', idOpcion: 'A' }), estadoInicial);
});

test('una partida terminada no muestra preguntas', () => {
  const resultado = { score: 70 };
  assert.deepEqual(recibir({ status: 'COMPLETED', result: resultado }), { fase: 'terminada', resultado });
});

test('un fallo conserva el mensaje y la acción; reintentar vuelve a cargar', () => {
  const estado = reducirPartida(estadoInicial, {
    tipo: 'fallo', error: new ErrorApi('GAME_NOT_FOUND', 'No se encontró la partida.', 404),
  });
  assert.deepEqual(estado, { fase: 'error', mensaje: 'No se encontró la partida.', accion: 'volver-inicio' });
  assert.equal(reducirPartida(estado, { tipo: 'cargar' }), estadoInicial);
});

test('una partida en curso sin pregunta se trata como error', () => {
  const estado = recibir({ status: 'IN_PROGRESS' });
  assert.equal(estado.fase, 'error');
  assert.equal(estado.accion, 'reintentar');
});
