/**
 * Tipos de la API, copiados de docs/CONTRATOS_API.md.
 * Los nombres de los campos son los del contrato y no se traducen.
 * Este archivo solo contiene JSDoc: no genera código.
 */

/** @typedef {'A' | 'B' | 'C' | 'D'} IdOpcion */

/** @typedef {'IN_PROGRESS' | 'COMPLETED'} EstadoPartida */

/**
 * @typedef {object} Opcion
 * @property {IdOpcion} id
 * @property {string} label
 */

/**
 * Pregunta tal como la ve el jugador: nunca incluye la respuesta correcta.
 *
 * @typedef {object} Pregunta
 * @property {string} id De "q-01" a "q-10", según la posición en la partida.
 * @property {number} position
 * @property {number} total
 * @property {string} prompt
 * @property {Opcion[]} options Siempre cuatro.
 */

/**
 * @typedef {object} Avance
 * @property {number} answered
 * @property {number} total
 */

/**
 * @typedef {object} Resultado
 * @property {string} id
 * @property {string} alias
 * @property {number} correctCount
 * @property {number} incorrectCount
 * @property {number} score De 0 a 100.
 * @property {string} finishedAt Fecha en formato ISO.
 */

/**
 * Respuesta de POST /api/games.
 *
 * @typedef {object} PartidaCreada
 * @property {string} gameId
 * @property {'IN_PROGRESS'} status
 * @property {Avance} progress
 * @property {Pregunta} question
 */

/**
 * Respuesta de GET /api/games/{gameId}.
 * Si está en curso trae `progress` y `question`; si terminó, trae `result`.
 *
 * @typedef {object} EstadoDePartida
 * @property {string} gameId
 * @property {EstadoPartida} status
 * @property {Avance} [progress]
 * @property {Pregunta} [question]
 * @property {Resultado} [result]
 */

/**
 * Respuesta de POST /api/games/{gameId}/answers.
 *
 * @typedef {object} Retroalimentacion
 * @property {string} gameId
 * @property {EstadoPartida} status
 * @property {string} acceptedQuestionId
 * @property {boolean} isCorrect
 * @property {IdOpcion} correctOptionId
 * @property {Avance} progress
 * @property {Pregunta | null} nextQuestion Es null en la décima respuesta.
 * @property {Resultado} [result] Solo en la décima respuesta.
 */

/**
 * @typedef {object} FilaClasificacion
 * @property {number} rank
 * @property {string} alias
 * @property {string | null} [avatarId] Null si la partida se creó sin avatar.
 * @property {number} correctCount
 * @property {number} incorrectCount
 * @property {number} score
 * @property {string} finishedAt
 */

/**
 * Respuesta de GET /api/leaderboard.
 *
 * @typedef {object} Clasificacion
 * @property {FilaClasificacion[]} items Ya viene ordenada; puede estar vacía.
 */

export {};
