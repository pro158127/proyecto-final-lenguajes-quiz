'use client';

import { useState } from 'react';

function gameStateFrom(payload) {
  return {
    gameId: payload.gameId,
    status: payload.status,
    progress: payload.progress ?? null,
    question: payload.question ?? null,
    feedback: null,
    nextQuestion: null,
    result: payload.result ?? null,
  };
}

export default function BackendTestPanel() {
  const [alias, setAlias] = useState('Prueba Vercel');
  const [game, setGame] = useState(null);
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [leaderboard, setLeaderboard] = useState(null);
  const [requests, setRequests] = useState([]);

  function recordRequest(endpoint, status, ok) {
    setRequests((current) => [
      ...current.slice(-7),
      { id: `${Date.now()}-${current.length}`, endpoint, status, ok },
    ]);
  }

  async function requestApi(endpoint, url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        ...options,
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...options.headers,
        },
      });
    } catch {
      recordRequest(endpoint, 'sin respuesta', false);
      throw new Error('No se pudo contactar la API. Comprueba que la aplicación esté desplegada y disponible.');
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      recordRequest(endpoint, `${response.status} · respuesta no JSON`, false);
      throw new Error('La API respondió con un formato inesperado.');
    }

    recordRequest(endpoint, `${response.status} ${response.statusText}`, response.ok);
    if (!response.ok) {
      throw new Error(payload?.error?.message ?? `La API respondió con el estado ${response.status}.`);
    }
    return payload;
  }

  async function startTest(event) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    setGame(null);
    setSelectedOptionId('');

    try {
      const created = await requestApi('POST /api/games', '/api/games', {
        method: 'POST',
        body: JSON.stringify({ alias }),
      });
      if (!created.gameId) throw new Error('La API no devolvió el identificador de la partida.');

      setGame(gameStateFrom(created));
      const recovered = await requestApi(
        'GET /api/games/{gameId}',
        `/api/games/${encodeURIComponent(created.gameId)}`,
      );
      setGame(gameStateFrom(recovered));
      setStatusMessage('Conexión confirmada: la partida se creó y se recuperó desde el backend.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function recoverGame() {
    if (!game?.gameId) return;
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const recovered = await requestApi(
        'GET /api/games/{gameId}',
        `/api/games/${encodeURIComponent(game.gameId)}`,
      );
      setGame(gameStateFrom(recovered));
      setSelectedOptionId('');
      setStatusMessage('Estado de la partida recuperado desde el backend.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (!game?.question || !selectedOptionId) return;
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const answer = await requestApi(
        'POST /api/games/{gameId}/answers',
        `/api/games/${encodeURIComponent(game.gameId)}/answers`,
        {
          method: 'POST',
          body: JSON.stringify({
            questionId: game.question.id,
            selectedOptionId,
          }),
        },
      );
      setGame((current) => ({
        ...current,
        status: answer.status,
        progress: answer.progress,
        feedback: {
          isCorrect: answer.isCorrect,
          correctOptionId: answer.correctOptionId,
        },
        nextQuestion: answer.nextQuestion,
        result: answer.result ?? null,
      }));
      setSelectedOptionId('');
      setStatusMessage('La respuesta fue aceptada por el backend.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function loadLeaderboard() {
    setBusy(true);
    setErrorMessage('');
    setStatusMessage('');
    setLeaderboard(null);

    try {
      const payload = await requestApi(
        'GET /api/leaderboard?limit=5',
        '/api/leaderboard?limit=5',
      );
      if (!Array.isArray(payload.items)) throw new Error('La API no devolvió una lista de resultados válida.');
      setLeaderboard(payload.items);
      setStatusMessage('Clasificación consultada correctamente desde el backend.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  function continueGame() {
    setGame((current) => ({
      ...current,
      question: current.nextQuestion,
      feedback: null,
      nextQuestion: null,
    }));
  }

  return (
    <section className="test-panel" aria-labelledby="test-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Smoke test</p>
          <h2 id="test-heading">Recorrido de la API</h2>
        </div>
        <span className="badge">Mismo origen · /api</span>
      </div>

      <form className="start-form" onSubmit={startTest}>
        <label htmlFor="test-alias">Alias de prueba</label>
        <div className="start-controls">
          <input
            id="test-alias"
            name="alias"
            value={alias}
            onChange={(event) => setAlias(event.target.value)}
            minLength={2}
            maxLength={20}
            required
            disabled={busy}
          />
          <button type="submit" disabled={busy}>
            {busy ? 'Conectando…' : 'Crear y recuperar partida'}
          </button>
        </div>
        <p className="hint">
          Crea una sesión real en la base de datos. Completa las diez preguntas para guardar un
          resultado en la clasificación.
        </p>
      </form>

      {errorMessage && <p className="message error" role="alert">{errorMessage}</p>}
      {statusMessage && <p className="message success" role="status">{statusMessage}</p>}

      {game && (
        <section className="game-test" aria-label="Estado de la partida de prueba">
          <div className="session-summary">
            <div>
              <span className="summary-label">ID de partida</span>
              <code>{game.gameId}</code>
            </div>
            <button type="button" className="secondary-button" onClick={recoverGame} disabled={busy}>
              Recuperar estado
            </button>
          </div>

          {game.progress && (
            <div className="progress-block">
              <div className="progress-label">
                <span>Progreso</span>
                <span>{game.progress.answered} / {game.progress.total}</span>
              </div>
              <progress value={game.progress.answered} max={game.progress.total}>
                {game.progress.answered} de {game.progress.total}
              </progress>
            </div>
          )}

          {game.question && (
            <form className="question-form" onSubmit={submitAnswer}>
              <fieldset disabled={busy || Boolean(game.feedback)}>
                <legend>
                  Pregunta {game.question.position}: {game.question.prompt}
                </legend>
                {game.question.options.map((option) => (
                  <label className="option" key={option.id}>
                    <input
                      type="radio"
                      name="answer"
                      value={option.id}
                      checked={selectedOptionId === option.id}
                      onChange={() => setSelectedOptionId(option.id)}
                    />
                    <span><strong>{option.id}.</strong> {option.label}</span>
                  </label>
                ))}
              </fieldset>
              {!game.feedback && (
                <button type="submit" disabled={busy || !selectedOptionId}>
                  {busy ? 'Enviando…' : 'Enviar respuesta'}
                </button>
              )}
            </form>
          )}

          {game.feedback && (
            <div className={`feedback ${game.feedback.isCorrect ? 'correct' : 'incorrect'}`} role="status">
              <p>{game.feedback.isCorrect ? 'Respuesta correcta.' : 'Respuesta incorrecta.'}</p>
              {!game.feedback.isCorrect && (
                <p>La opción correcta era {game.feedback.correctOptionId}.</p>
              )}
              {game.nextQuestion && (
                <button type="button" onClick={continueGame}>Continuar</button>
              )}
            </div>
          )}

          {game.result && (
            <div className="result-card" role="status">
              <h3>Resultado guardado</h3>
              <p>{game.result.alias}: {game.result.correctCount} aciertos · {game.result.score}/100 puntos</p>
              <button type="button" className="secondary-button" onClick={recoverGame} disabled={busy}>
                Verificar resultado guardado
              </button>
            </div>
          )}
        </section>
      )}

      <section className="leaderboard-check" aria-labelledby="leaderboard-check-heading">
        <div className="leaderboard-heading">
          <div>
            <h3 id="leaderboard-check-heading">Prueba de clasificación</h3>
            <p className="hint">Consulta los cinco mejores resultados guardados.</p>
          </div>
          <button type="button" className="secondary-button" onClick={loadLeaderboard} disabled={busy}>
            {busy ? 'Consultando…' : 'Consultar clasificación'}
          </button>
        </div>
        {leaderboard !== null && (
          leaderboard.length === 0 ? (
            <p className="hint" role="status">La API respondió correctamente; aún no hay resultados guardados.</p>
          ) : (
            <ol className="leaderboard-results" aria-live="polite">
              {leaderboard.map((item) => (
                <li key={`${item.rank}-${item.alias}`}>
                  <span className="leaderboard-rank">#{item.rank}</span>
                  <strong>{item.alias}</strong>
                  <span>{item.correctCount}/10 · {item.score}/100 puntos</span>
                </li>
              ))}
            </ol>
          )
        )}
      </section>

      <section className="request-log" aria-labelledby="request-log-heading">
        <h3 id="request-log-heading">Solicitudes realizadas</h3>
        {requests.length === 0 ? (
          <p className="hint">Aún no se han enviado solicitudes.</p>
        ) : (
          <ol aria-live="polite">
            {requests.map((request) => (
              <li key={request.id}>
                <span className={request.ok ? 'request-ok' : 'request-failed'} aria-hidden="true">
                  {request.ok ? '✓' : '!'}
                </span>
                <code>{request.endpoint}</code>
                <span>{request.status}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}
