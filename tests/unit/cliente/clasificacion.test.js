import test from 'node:test';
import assert from 'node:assert/strict';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { cargarClasificacion, formatearFecha } from '../../../src/client/logica/clasificacion.js';

const fila = (rank, alias, score) => ({
  rank, alias, score, correctCount: score / 10, incorrectCount: 10 - score / 10, finishedAt: '2026-12-01T15:30:00.000Z',
});
const con = (obtenerClasificacion) => ({ obtenerClasificacion });

test('RF6: pide cinco y conserva el orden y la posición del servidor', async () => {
  // A propósito no está ordenada por puntaje: el cliente no debe reordenar.
  const items = [fila(1, 'Ana', 80), fila(2, 'Beto', 100), fila(3, 'Cami', 90)];
  let limite;
  const estado = await cargarClasificacion(con(async (valor) => { limite = valor; return { items }; }));
  assert.equal(limite, 5);
  assert.deepEqual(estado, { fase: 'lista', filas: items });
});

test('una lista vacía es un resultado válido', async () => {
  assert.deepEqual(await cargarClasificacion(con(async () => ({ items: [] }))), { fase: 'vacia' });
});

test('P7: un fallo de lectura nunca se presenta como clasificación vacía', async () => {
  const estado = await cargarClasificacion(con(async () => {
    throw new ErrorApi('STORAGE_UNAVAILABLE', 'No fue posible acceder a los datos.', 503);
  }));
  assert.deepEqual(estado, { fase: 'error', mensaje: 'No fue posible acceder a los datos.' });
});

test('una fila incompleta invalida la respuesta', async () => {
  const estado = await cargarClasificacion(con(async () => ({ items: [{ rank: 1, alias: 'Ana' }] })));
  assert.equal(estado.fase, 'error');
});

test('una fecha ilegible no rompe la fila', () => {
  assert.match(formatearFecha('2026-12-01T15:30:00.000Z'), /2026/);
  assert.equal(formatearFecha('no es fecha'), '');
  assert.equal(formatearFecha(undefined), '');
});
