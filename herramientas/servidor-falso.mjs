/**
 * Servidor falso de la API: SOLO para desarrollo mientras no hay Supabase.
 * Imita los cuatro endpoints de docs/CONTRATOS_API.md y puntúa con src/domain/.
 * Guarda todo en memoria: al reiniciarlo se borra el historial.
 *
 * Uso: node herramientas/servidor-falso.mjs
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { DomainError } from '../src/domain/errors.js';
import { createGame } from '../src/domain/game.js';
import { Question } from '../src/domain/question.js';
import { normalizeAlias, normalizeAvatarId, selectGameQuestions } from '../src/domain/validation.js';

const PUERTO = 4000;
const ORIGEN_PERMITIDO = 'http://localhost:3000';
const FORMATO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const leerDatos = (nombre) => JSON.parse(readFileSync(new URL(`../src/data/${nombre}`, import.meta.url), 'utf8'));
const preguntas = selectGameQuestions(leerDatos('cultura_general_colombia.json'), leerDatos('seleccion_partida.json'))
  .map((origen, indice) => new Question(origen, indice + 1));

const partidas = new Map();
const resultados = []; // En orden de registro, que es el que resuelve los empates.

function buscarPartida(idPartida) {
  if (!FORMATO_ID.test(idPartida)) {
    throw new DomainError('INVALID_REQUEST', 'El identificador de partida no tiene un formato válido.', 400);
  }
  const partida = partidas.get(idPartida);
  if (!partida) throw new DomainError('GAME_NOT_FOUND', 'No se encontró la partida.', 404);
  if (partida.status === 'IN_PROGRESS' && Date.parse(partida.expiresAt) <= Date.now()) {
    throw new DomainError('GAME_EXPIRED', 'La partida expiró. Inicia una nueva.', 410);
  }
  return partida;
}

function iniciar({ alias, avatarId }) {
  const partida = createGame({
    gameId: randomUUID(), alias: normalizeAlias(alias), avatarId: normalizeAvatarId(avatarId),
    questions: preguntas, createdAt: new Date().toISOString(),
  });
  partidas.set(partida.id, partida);
  return partida.publicState();
}

function responder(idPartida, { questionId, selectedOptionId }) {
  if (!/^q-(0[1-9]|10)$/.test(questionId) || !['A', 'B', 'C', 'D'].includes(selectedOptionId)) {
    throw new DomainError('INVALID_ANSWER', 'Envía una pregunta y una opción válidas.', 400);
  }
  const { game, response, duplicate } = buscarPartida(idPartida).answer({
    questionId, selectedOptionId, resultId: randomUUID(), finishedAt: new Date().toISOString(),
  });
  if (!duplicate) {
    partidas.set(idPartida, game);
    if (response.result) resultados.push({ ...response.result, avatarId: game.avatarId });
  }
  return response;
}

function clasificar(limite) {
  if (!Number.isInteger(limite) || limite < 1 || limite > 5) {
    throw new DomainError('INVALID_LIMIT', 'El límite debe estar entre 1 y 5.', 400);
  }
  const mejores = [...resultados].sort((a, b) => b.score - a.score).slice(0, limite);
  return { items: mejores.map(({ id, ...resultado }, indice) => ({ rank: indice + 1, ...resultado })) };
}

async function leerCuerpo(peticion) {
  let texto = '';
  for await (const parte of peticion.setEncoding('utf8')) texto += parte;
  try {
    const cuerpo = JSON.parse(texto);
    if (cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo)) return cuerpo;
  } catch {
    // Se informa abajo.
  }
  throw new DomainError('INVALID_REQUEST', 'El cuerpo debe ser un objeto JSON.', 400);
}

async function atender(peticion) {
  const { pathname, searchParams } = new URL(peticion.url, `http://localhost:${PUERTO}`);
  const [, idPartida, respuestas] = pathname.match(/^\/api\/games\/([^/]+)(\/answers)?$/) ?? [];

  if (peticion.method === 'POST' && pathname === '/api/games') return [201, iniciar(await leerCuerpo(peticion))];
  if (peticion.method === 'POST' && respuestas) return [200, responder(idPartida, await leerCuerpo(peticion))];
  if (peticion.method === 'GET' && idPartida && !respuestas) return [200, buscarPartida(idPartida).publicState()];
  if (peticion.method === 'GET' && pathname === '/api/leaderboard') {
    return [200, clasificar(Number(searchParams.get('limit') ?? 5))];
  }
  throw new DomainError('NOT_FOUND', 'Ruta no disponible en el servidor falso.', 404);
}

if (process.env.NODE_ENV === 'production') {
  throw new Error('El servidor falso es solo para desarrollo.');
}

createServer(async (peticion, respuesta) => {
  respuesta.setHeader('Access-Control-Allow-Origin', ORIGEN_PERMITIDO);
  respuesta.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  respuesta.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  if (peticion.method === 'OPTIONS') return respuesta.writeHead(204).end();

  let estado;
  let datos;
  try {
    [estado, datos] = await atender(peticion);
  } catch (error) {
    const esperado = error instanceof DomainError;
    if (!esperado) console.error(error);
    estado = esperado ? error.status : 500;
    datos = { error: { code: esperado ? error.code : 'STORAGE_UNAVAILABLE', message: error.message } };
  }
  console.log(`${peticion.method} ${peticion.url} -> ${estado}`);
  respuesta.writeHead(estado, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  respuesta.end(JSON.stringify(datos));
}).listen(PUERTO, 'localhost', () => {
  console.log(`Servidor falso en http://localhost:${PUERTO}/api (acepta peticiones de ${ORIGEN_PERMITIDO})`);
});
