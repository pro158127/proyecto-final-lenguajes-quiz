/** Textos visibles de la interfaz, reunidos en un solo lugar. */
export const textos = Object.freeze({
  nombreApp: 'Sabe a Colombia',
  metadatos: Object.freeze({
    titulo: 'Sabe a Colombia | Trivia de regionalismos',
    descripcion: 'Trivia para poner a prueba lo que sabes de los regionalismos colombianos.',
  }),
  inicio: Object.freeze({
    titulo: '¿Qué tanto sabes de los regionalismos de Colombia?',
    descripcion: 'Una trivia de diez preguntas para recorrer palabras y expresiones de distintas regiones.',
    consultarClasificacion: 'Consultar la API de clasificación',
    enConstruccion: 'El juego está en construcción.',
  }),
  // Los errores del contrato traen su propio mensaje; estos cubren lo que el servidor no alcanza a explicar.
  errores: Object.freeze({
    sinConexion: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    respuestaInvalida: 'El servidor respondió algo que no entendimos. Inténtalo de nuevo.',
  }),
});
