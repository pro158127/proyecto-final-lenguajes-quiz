import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { getSupabase } from '../../src/server/supabase.js';
import { gameQuestions } from '../../src/server/question-data.js';
import { GET as getGame } from '../../app/api/games/[gameId]/route.js';
import { POST as createGame } from '../../app/api/games/route.js';
import { POST as submitAnswer } from '../../app/api/games/[gameId]/answers/route.js';
import { GET as getLeaderboard } from '../../app/api/leaderboard/route.js';

process.env.SUPABASE_URL = 'https://test-project.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

const sessions = new Map();
const results = new Map();
const tableFailures = new Map();
let rpcCalls = 0;
let sequence = 0;
let client;
let originalFrom;
let originalRpc;

function tableQuery(table) {
  const filters = [];
  const orderings = [];
  let maximumRows;
  const query = {
    insert(values) {
      if (table !== 'game_sessions') throw new Error(`Unexpected insert into ${table}`);
      if (tableFailures.has(table)) {
        return Promise.resolve({ error: new Error(tableFailures.get(table)) });
      }
      sessions.set(values.id, structuredClone(values));
      return Promise.resolve({ error: null });
    },
    select() {
      return this;
    },
    eq(column, value) {
      filters.push([column, value]);
      return this;
    },
    maybeSingle() {
      if (tableFailures.has(table)) {
        return Promise.resolve({ data: null, error: new Error(tableFailures.get(table)) });
      }
      return Promise.resolve({ data: selectRows(table, filters)[0] ?? null, error: null });
    },
    order(column, { ascending = true } = {}) {
      orderings.push({ column, ascending });
      return this;
    },
    limit(limit) {
      maximumRows = limit;
      return this;
    },
    then(resolve, reject) {
      if (tableFailures.has(table)) {
        return Promise.resolve({ data: null, error: new Error(tableFailures.get(table)) }).then(resolve, reject);
      }
      const rows = selectRows(table, filters);
      if (table === 'game_results') {
        rows.forEach((row) => {
          row.game_sessions = { avatar_id: sessions.get(row.game_id)?.avatar_id ?? null };
        });
      }
      rows.sort((left, right) => {
        for (const { column, ascending } of orderings) {
          const compared = left[column] < right[column] ? -1 : left[column] > right[column] ? 1 : 0;
          if (compared !== 0) return ascending ? compared : -compared;
        }
        return 0;
      });
      return Promise.resolve({
        data: rows.slice(0, maximumRows ?? rows.length),
        error: null,
      }).then(resolve, reject);
    },
  };
  return query;
}

function selectRows(table, filters) {
  const rows = table === 'game_sessions' ? [...sessions.values()]
    : table === 'game_results' ? [...results.values()]
      : [];
  return rows.filter((row) => filters.every(([column, value]) => row[column] === value));
}

function error(message) {
  return { data: null, error: new Error(message) };
}

function applyGameAnswer(functionName, parameters) {
  assert.equal(functionName, 'apply_game_answer');
  rpcCalls += 1;
  const session = sessions.get(parameters.p_game_id);
  if (!session) return error('GAME_NOT_FOUND');
  if (session.status === 'IN_PROGRESS' && Date.parse(session.expires_at) <= Date.now()) {
    return error('GAME_EXPIRED');
  }
  if (session.last_question_id === parameters.p_question_id) {
    return session.last_option_id === parameters.p_option_id
      ? { data: session.last_response, error: null }
      : error('QUESTION_ALREADY_ANSWERED');
  }
  if (session.status !== 'IN_PROGRESS') return error('GAME_ALREADY_COMPLETED');
  if (session.current_position !== parameters.p_expected_position) {
    return error('QUESTION_OUT_OF_ORDER');
  }

  Object.assign(session, {
    current_position: parameters.p_current_position,
    answers: structuredClone(parameters.p_answers),
    status: parameters.p_status,
    last_question_id: parameters.p_question_id,
    last_option_id: parameters.p_option_id,
    last_response: structuredClone(parameters.p_last_response),
  });

  if (parameters.p_result && !results.has(session.id)) {
    const result = parameters.p_result;
    results.set(session.id, {
      id: result.id,
      game_id: session.id,
      alias: result.alias,
      correct_count: result.correctCount,
      score: result.score,
      created_at: result.finishedAt,
      sequence: ++sequence,
    });
  }

  return { data: parameters.p_last_response, error: null };
}

function jsonRequest(url, body) {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function answer(gameId, questionId, selectedOptionId) {
  return submitAnswer(
    jsonRequest(`http://localhost/api/games/${gameId}/answers`, { questionId, selectedOptionId }),
    { params: Promise.resolve({ gameId }) },
  );
}

before(() => {
  client = getSupabase();
  originalFrom = client.from;
  originalRpc = client.rpc;
  client.from = (table) => tableQuery(table);
  client.rpc = (functionName, parameters) => applyGameAnswer(functionName, parameters);
});

beforeEach(() => {
  sessions.clear();
  results.clear();
  tableFailures.clear();
  rpcCalls = 0;
  sequence = 0;
});

after(() => {
  client.from = originalFrom;
  client.rpc = originalRpc;
});

test('el ciclo de partida persiste respuestas, resultado final y reintentos idempotentes', async () => {
  const createResponse = await createGame(jsonRequest('http://localhost/api/games', { alias: '  Prueba ciclo  ' }));
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();
  assert.equal(created.status, 'IN_PROGRESS');
  assert.equal(sessions.get(created.gameId).alias, 'Prueba ciclo');
  assert.equal(sessions.get(created.gameId).avatar_id, null);

  const recoveredResponse = await getGame(
    new Request(`http://localhost/api/games/${created.gameId}`),
    { params: Promise.resolve({ gameId: created.gameId }) },
  );
  assert.equal(recoveredResponse.status, 200);
  assert.deepEqual(await recoveredResponse.json(), created);

  const firstQuestion = gameQuestions[0];
  const firstAnswer = await answer(created.gameId, firstQuestion.id, firstQuestion.correctOptionId);
  assert.equal(firstAnswer.status, 200);
  const acceptedAnswer = await firstAnswer.json();
  assert.equal(acceptedAnswer.isCorrect, true);
  assert.equal(acceptedAnswer.progress.answered, 1);
  assert.equal(rpcCalls, 1);

  const repeatedAnswer = await answer(created.gameId, firstQuestion.id, firstQuestion.correctOptionId);
  assert.equal(repeatedAnswer.status, 200);
  assert.deepEqual(await repeatedAnswer.json(), acceptedAnswer);
  assert.equal(rpcCalls, 1);

  const changedAnswer = await answer(
    created.gameId,
    firstQuestion.id,
    ['A', 'B', 'C', 'D'].find((option) => option !== firstQuestion.correctOptionId),
  );
  assert.equal(changedAnswer.status, 409);
  assert.equal((await changedAnswer.json()).error.code, 'QUESTION_ALREADY_ANSWERED');
  assert.equal(rpcCalls, 1);

  for (const question of gameQuestions.slice(1)) {
    const response = await answer(created.gameId, question.id, question.correctOptionId);
    assert.equal(response.status, 200);
  }

  const completedSession = sessions.get(created.gameId);
  const persistedResult = results.get(created.gameId);
  assert.equal(completedSession.status, 'COMPLETED');
  assert.equal(completedSession.current_position, 10);
  assert.equal(persistedResult.correct_count, 10);
  assert.equal(persistedResult.score, 100);
  assert.equal(results.size, 1);
  assert.equal(rpcCalls, 10);

  const repeatedFinalAnswer = await answer(
    created.gameId,
    gameQuestions[9].id,
    gameQuestions[9].correctOptionId,
  );
  assert.equal(repeatedFinalAnswer.status, 200);
  assert.equal((await repeatedFinalAnswer.json()).status, 'COMPLETED');
  assert.equal(rpcCalls, 10);
  assert.equal(results.size, 1);

  const finalStateResponse = await getGame(
    new Request(`http://localhost/api/games/${created.gameId}`),
    { params: Promise.resolve({ gameId: created.gameId }) },
  );
  assert.equal(finalStateResponse.status, 200);
  const finalState = await finalStateResponse.json();
  assert.equal(finalState.status, 'COMPLETED');
  assert.equal(finalState.result.score, 100);
  assert.equal(finalState.result.correctCount, 10);
});

test('una sesión expirada no se recupera ni acepta respuestas', async () => {
  const createResponse = await createGame(jsonRequest('http://localhost/api/games', { alias: 'Expirada' }));
  const created = await createResponse.json();
  sessions.get(created.gameId).expires_at = new Date(Date.now() - 1000).toISOString();

  const stateResponse = await getGame(
    new Request(`http://localhost/api/games/${created.gameId}`),
    { params: Promise.resolve({ gameId: created.gameId }) },
  );
  assert.equal(stateResponse.status, 410);
  assert.equal((await stateResponse.json()).error.code, 'GAME_EXPIRED');

  const answerResponse = await answer(created.gameId, 'q-01', 'A');
  assert.equal(answerResponse.status, 410);
  assert.equal((await answerResponse.json()).error.code, 'GAME_EXPIRED');
  assert.equal(rpcCalls, 0);
});

test('POST /api/games guarda un avatar válido', async () => {
  const response = await createGame(jsonRequest('http://localhost/api/games', {
    alias: 'Avatar válido',
    avatarId: 'jaguar',
  }));
  assert.equal(response.status, 201);

  const game = await response.json();
  assert.equal(sessions.get(game.gameId).avatar_id, 'jaguar');
});

test('POST /api/games rechaza un avatar inválido antes de guardar', async () => {
  const response = await createGame(jsonRequest('http://localhost/api/games', {
    alias: 'Avatar inválido',
    avatarId: 'dragon',
  }));
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: { code: 'INVALID_AVATAR', message: 'Selecciona un avatar válido.' },
  });
  assert.equal(sessions.size, 0);
});

test('la clasificación devuelve los cinco mejores, desempata por secuencia y admite lista vacía', async () => {
  const fixtures = [
    { game_id: 'game-100', alias: 'Puntaje máximo', correct_count: 10, score: 100, created_at: '2026-12-01T10:00:00Z', sequence: 10, avatar_id: 'guacamaya' },
    { game_id: 'game-90-b', alias: 'Empate posterior', correct_count: 9, score: 90, created_at: '2026-12-01T09:00:00Z', sequence: 7, avatar_id: null },
    { game_id: 'game-90-a', alias: 'Empate anterior', correct_count: 9, score: 90, created_at: '2026-12-01T11:00:00Z', sequence: 3, avatar_id: 'tucan' },
    { game_id: 'game-80-b', alias: 'Ochenta posterior', correct_count: 8, score: 80, created_at: '2026-12-01T08:00:00Z', sequence: 9, avatar_id: null },
    { game_id: 'game-80-a', alias: 'Ochenta anterior', correct_count: 8, score: 80, created_at: '2026-12-01T12:00:00Z', sequence: 2, avatar_id: 'condor' },
    { game_id: 'game-70', alias: 'Sexto lugar', correct_count: 7, score: 70, created_at: '2026-12-01T07:00:00Z', sequence: 1, avatar_id: 'perezoso' },
  ];
  fixtures.forEach((result) => {
    results.set(result.game_id, result);
    sessions.set(result.game_id, { avatar_id: result.avatar_id });
  });

  const response = await getLeaderboard(new Request('http://localhost/api/leaderboard?limit=5'));
  assert.equal(response.status, 200);
  const leaderboard = await response.json();
  assert.deepEqual(leaderboard.items.map((item) => item.alias), [
    'Puntaje máximo',
    'Empate anterior',
    'Empate posterior',
    'Ochenta anterior',
    'Ochenta posterior',
  ]);
  assert.deepEqual(leaderboard.items.map((item) => item.rank), [1, 2, 3, 4, 5]);
  assert.deepEqual(leaderboard.items.map((item) => item.avatarId), [
    'guacamaya',
    'tucan',
    null,
    'condor',
    null,
  ]);

  results.clear();
  const emptyResponse = await getLeaderboard(new Request('http://localhost/api/leaderboard?limit=5'));
  assert.equal(emptyResponse.status, 200);
  assert.deepEqual(await emptyResponse.json(), { items: [] });
});

test('los fallos de lectura y escritura no se presentan como éxitos', async () => {
  const loggedErrors = [];
  const originalConsoleError = console.error;
  console.error = (...args) => loggedErrors.push(args);

  let leaderboardResponse;
  let createResponse;
  try {
    tableFailures.set('game_results', 'database read failure');
    leaderboardResponse = await getLeaderboard(new Request('http://localhost/api/leaderboard?limit=5'));

    tableFailures.clear();
    tableFailures.set('game_sessions', 'database write failure');
    createResponse = await createGame(jsonRequest('http://localhost/api/games', { alias: 'Fallo DB' }));
  } finally {
    console.error = originalConsoleError;
  }

  for (const response of [leaderboardResponse, createResponse]) {
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.error.code, 'STORAGE_UNAVAILABLE');
    assert.doesNotMatch(body.error.message, /database .* failure/i);
  }
  assert.equal(loggedErrors.length, 2);
});