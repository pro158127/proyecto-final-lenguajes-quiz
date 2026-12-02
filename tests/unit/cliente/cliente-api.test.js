import test from 'node:test';
import assert from 'node:assert/strict';
import { POST as rutaCrearPartida } from '../../../app/api/games/route.js';
import { crearClienteApi } from '../../../src/client/api/cliente-api.js';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { accionParaError } from '../../../src/client/logica/acciones-error.js';
import { crearRepositorioPartidasApi } from '../../../src/client/repositorios/repositorio-partidas-api.js';

/** Repositorio cuyo "servidor" es una función; guarda cada petición recibida. */
function repositorioCon(responder) {
  const peticiones = [];
  const solicitar = async (url, opciones) => {
    peticiones.push({ url, ...opciones });
    return responder(url, opciones);
  };
  const repositorio = crearRepositorioPartidasApi(crearClienteApi({ solicitar }));
  return { repositorio, peticiones };
}

const json = (datos, estado = 200) => () => Response.json(datos, { status: estado });

test('iniciar envía solo el alias a POST /api/games', async () => {
  const { repositorio, peticiones } = repositorioCon(json({ gameId: 'abc' }, 201));
  const partida = await repositorio.iniciar('Luna');
  assert.equal(partida.gameId, 'abc');
  assert.equal(peticiones[0].url, '/api/games');
  assert.equal(peticiones[0].method, 'POST');
  assert.deepEqual(JSON.parse(peticiones[0].body), { alias: 'Luna' });
});

test('obtener consulta la partida sin cuerpo y protege el identificador en la URL', async () => {
  const { repositorio, peticiones } = repositorioCon(json({ gameId: 'abc' }));
  await repositorio.obtener('a/b');
  assert.equal(peticiones[0].url, '/api/games/a%2Fb');
  assert.equal(peticiones[0].method, 'GET');
  assert.equal(peticiones[0].body, undefined);
});

test('responder envía la pregunta y la opción, nunca puntajes', async () => {
  const { repositorio, peticiones } = repositorioCon(json({ isCorrect: true }));
  await repositorio.responder('abc', 'q-01', 'C');
  assert.equal(peticiones[0].url, '/api/games/abc/answers');
  assert.deepEqual(JSON.parse(peticiones[0].body), { questionId: 'q-01', selectedOptionId: 'C' });
});

test('la clasificación pide cinco resultados y acepta una lista vacía', async () => {
  const { repositorio, peticiones } = repositorioCon(json({ items: [] }));
  assert.deepEqual(await repositorio.obtenerClasificacion(), { items: [] });
  assert.equal(peticiones[0].url, '/api/leaderboard?limit=5');
});

test('una respuesta sin lista no se convierte en clasificación vacía', async () => {
  const { repositorio } = repositorioCon(json({}));
  await assert.rejects(repositorio.obtenerClasificacion(), { codigo: 'RESPUESTA_INVALIDA' });
});

test('un error del contrato conserva código, mensaje y estado HTTP', async () => {
  const { repositorio } = repositorioCon(json({
    error: { code: 'STORAGE_UNAVAILABLE', message: 'No fue posible acceder a los datos. Intenta de nuevo.' },
  }, 503));
  await assert.rejects(repositorio.obtenerClasificacion(), (error) => {
    assert.ok(error instanceof ErrorApi);
    assert.equal(error.codigo, 'STORAGE_UNAVAILABLE');
    assert.equal(error.message, 'No fue posible acceder a los datos. Intenta de nuevo.');
    assert.equal(error.estadoHttp, 503);
    return true;
  });
});

test('sin conexión se informa un error propio sin estado HTTP', async () => {
  const { repositorio } = repositorioCon(() => { throw new TypeError('fetch failed'); });
  await assert.rejects(repositorio.iniciar('Luna'), { codigo: 'SIN_CONEXION', estadoHttp: null });
});

test('una respuesta que no es JSON nunca cuenta como éxito', async () => {
  for (const estado of [200, 500]) {
    const { repositorio } = repositorioCon(() => new Response('<html>error</html>', { status: estado }));
    await assert.rejects(repositorio.iniciar('Luna'), { codigo: 'RESPUESTA_INVALIDA', estadoHttp: estado });
  }
});

test('un estado de error sin el formato del contrato se rechaza', async () => {
  const { repositorio } = repositorioCon(json({ detalle: 'otro formato' }, 500));
  await assert.rejects(repositorio.obtener('abc'), { codigo: 'RESPUESTA_INVALIDA' });
});

test('el cliente entiende la respuesta del Route Handler real ante un alias inválido', async () => {
  const { repositorio } = repositorioCon((url, opciones) => rutaCrearPartida(
    new Request(`http://localhost${url}`, { method: opciones.method, headers: opciones.headers, body: opciones.body }),
  ));
  await assert.rejects(repositorio.iniciar('  '), {
    codigo: 'INVALID_ALIAS', estadoHttp: 400, message: 'Escribe un alias de 2 a 20 caracteres.',
  });
});

test('cada código de error tiene la acción que indica el contrato', () => {
  const esperadas = {
    INVALID_ALIAS: 'corregir-alias',
    INVALID_REQUEST: 'volver-inicio',
    INVALID_ANSWER: 'recuperar-partida',
    INVALID_LIMIT: 'reintentar',
    QUESTION_OUT_OF_ORDER: 'recuperar-partida',
    QUESTION_ALREADY_ANSWERED: 'recuperar-partida',
    GAME_ALREADY_COMPLETED: 'ver-resultado',
    GAME_NOT_FOUND: 'volver-inicio',
    GAME_EXPIRED: 'volver-inicio',
    STORAGE_UNAVAILABLE: 'reintentar',
    SIN_CONEXION: 'reintentar',
    RESPUESTA_INVALIDA: 'reintentar',
  };
  for (const [codigo, accion] of Object.entries(esperadas)) {
    assert.equal(accionParaError({ codigo }), accion, codigo);
  }
});
