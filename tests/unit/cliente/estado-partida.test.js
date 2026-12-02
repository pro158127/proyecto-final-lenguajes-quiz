import test from 'node:test';
import assert from 'node:assert/strict';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { estadoInicial, marcaDeOpcion, reducirPartida } from '../../../src/client/logica/estado-partida.js';

const pregunta = {
  id: 'q-03', position: 3, total: 10, prompt: '¿?',
  options: ['A', 'B', 'C', 'D'].map((id) => ({ id, label: id })),
};

const recibir = (partida) => reducirPartida(estadoInicial, { tipo: 'partida-recibida', partida });
const respondiendo = () => recibir({ status: 'IN_PROGRESS', question: pregunta });

test('RF2: una partida en curso muestra la pregunta vigente sin nada marcado', () => {
  assert.deepEqual(respondiendo(), {
    fase: 'respondiendo', pregunta, seleccion: null, enviando: false, fallo: null, bloqueada: false,
  });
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

const siguiente = { ...pregunta, id: 'q-04', position: 4 };
const aplicar = (estado, ...acciones) => acciones.reduce(reducirPartida, estado);
const enviando = (idOpcion = 'B') => aplicar(respondiendo(), { tipo: 'seleccionar', idOpcion }, { tipo: 'confirmar' });
const respuesta = (cambios = {}) => ({
  tipo: 'respuesta-recibida',
  respuesta: {
    status: 'IN_PROGRESS', acceptedQuestionId: 'q-03', isCorrect: true,
    correctOptionId: 'B', nextQuestion: siguiente, ...cambios,
  },
});

test('RF3: confirmar sin selección avisa y no envía', () => {
  const estado = aplicar(respondiendo(), { tipo: 'confirmar' });
  assert.equal(estado.enviando, false);
  assert.deepEqual(estado.fallo, { mensaje: 'Selecciona una opción antes de confirmar.', accion: 'elegir-opcion' });
  assert.equal(aplicar(estado, { tipo: 'seleccionar', idOpcion: 'A' }).fallo, null);
});

test('RF3: mientras se envía no se puede cambiar ni confirmar otra vez', () => {
  const estado = enviando();
  assert.equal(estado.enviando, true);
  assert.equal(reducirPartida(estado, { tipo: 'seleccionar', idOpcion: 'C' }), estado);
  assert.equal(reducirPartida(estado, { tipo: 'confirmar' }), estado);
});

test('RF3: tras la respuesta la pregunta queda bloqueada, también ante respuestas repetidas', () => {
  const estado = aplicar(enviando(), respuesta());
  assert.equal(estado.fase, 'retroalimentacion');
  for (const accion of [{ tipo: 'seleccionar', idOpcion: 'C' }, { tipo: 'confirmar' }, respuesta({ isCorrect: false })]) {
    assert.equal(reducirPartida(estado, accion), estado);
  }
});

test('las marcas solo aparecen con la retroalimentación', () => {
  const marcas = (estado) => ['A', 'B', 'C', 'D'].map((id) => marcaDeOpcion(estado, id));
  assert.deepEqual(marcas(enviando()), ['normal', 'normal', 'normal', 'normal']);
  assert.deepEqual(marcas(aplicar(enviando(), respuesta())), ['normal', 'correcta', 'normal', 'normal']);
  assert.deepEqual(
    marcas(aplicar(enviando('D'), respuesta({ isCorrect: false }))),
    ['normal', 'correcta', 'normal', 'incorrecta'],
  );
});

test('continuar muestra la siguiente pregunta limpia, sin pedirla de nuevo', () => {
  const estado = aplicar(enviando(), respuesta(), { tipo: 'continuar' });
  assert.deepEqual(estado, {
    fase: 'respondiendo', pregunta: siguiente, seleccion: null, enviando: false, fallo: null, bloqueada: false,
  });
  assert.equal(reducirPartida(estado, { tipo: 'continuar' }), estado);
});

test('en la décima respuesta se ve la retroalimentación y continuar termina la partida', () => {
  const resultado = { score: 70 };
  const estado = aplicar(enviando(), respuesta({ status: 'COMPLETED', nextQuestion: null, result: resultado }));
  assert.equal(estado.fase, 'retroalimentacion');
  assert.deepEqual(reducirPartida(estado, { tipo: 'continuar' }), { fase: 'terminada', resultado });
});

test('un envío fallido conserva la selección, no muestra marcas y permite reintentar', () => {
  const estado = aplicar(enviando(), {
    tipo: 'envio-fallido', error: new ErrorApi('STORAGE_UNAVAILABLE', 'No fue posible acceder a los datos.', 503),
  });
  assert.equal(estado.fase, 'respondiendo');
  assert.equal(estado.seleccion, 'B');
  assert.equal(estado.fallo.accion, 'reintentar');
  assert.equal(marcaDeOpcion(estado, 'B'), 'normal');
  assert.equal(reducirPartida(estado, { tipo: 'confirmar' }).enviando, true);
});

test('tras un envío fallido la opción queda bloqueada y reintentar reenvía la misma', () => {
  const fallido = aplicar(enviando('B'), {
    tipo: 'envio-fallido', error: new ErrorApi('SIN_CONEXION', 'Sin conexión.'),
  });
  assert.equal(fallido.bloqueada, true);
  assert.equal(reducirPartida(fallido, { tipo: 'seleccionar', idOpcion: 'C' }), fallido);

  const reintento = reducirPartida(fallido, { tipo: 'confirmar' });
  assert.equal(reintento.enviando, true);
  assert.equal(reintento.seleccion, 'B');
  assert.equal(reintento.bloqueada, true);
});

test('una respuesta incompleta o de otra pregunta no cuenta como aceptada', () => {
  const invalidas = [
    { acceptedQuestionId: 'q-02' },
    { isCorrect: undefined },
    { nextQuestion: null },
    { status: 'COMPLETED', nextQuestion: null },
  ];
  for (const cambios of invalidas) {
    const estado = aplicar(enviando(), respuesta(cambios));
    assert.equal(estado.fase, 'respondiendo');
    assert.equal(estado.enviando, false);
    assert.equal(estado.fallo.accion, 'reintentar');
  }
});
