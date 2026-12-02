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
    etiquetaAlias: 'Alias',
    ayudaAlias: 'Entre 2 y 20 caracteres.',
    iniciar: 'Iniciar partida',
    creando: 'Creando partida…',
  }),
  partida: Object.freeze({
    cargando: 'Cargando la pregunta…',
    noDisponible: 'No pudimos abrir la partida',
    terminada: 'Esta partida ya terminó',
    leyendaOpciones: 'Opciones de respuesta',
    avance: (posicion, total) => `Pregunta ${posicion} de ${total}`,
  }),
  comunes: Object.freeze({
    reintentar: 'Reintentar',
    volverInicio: 'Volver al inicio',
  }),
  // Los errores del contrato traen su propio mensaje; estos cubren lo que el servidor no alcanza a explicar.
  errores: Object.freeze({
    sinConexion: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    respuestaInvalida: 'El servidor respondió algo que no entendimos. Inténtalo de nuevo.',
  }),
});
