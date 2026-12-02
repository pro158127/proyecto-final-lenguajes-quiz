/**
 * Prueba P5: juega por HTTP seis partidas con puntajes 50, 90, 90, 20, 80 y 100 (en ese
 * orden) e imprime la clasificación.
 *
 * Uso: node herramientas/prueba-clasificacion.mjs <URL base de la API> [--permitir-remoto]
 * Sin argumentos muestra la ayuda. Contra algo que no sea localhost exige --permitir-remoto.
 *
 * ATENCIÓN: ESCRIBE DATOS REALES en el servidor que se le indique. Ser localhost no basta:
 * npm run dev con las claves en .env.local escribe en el Supabase real.
 *
 * Las respuestas correctas se aprenden solo de la retroalimentación del servidor. Para ello:
 *   1. Una partida de aprendizaje contesta 9 preguntas y se deja sin terminar (no se registra).
 *   2. Una partida de calibración se termina para conocer la décima: SÍ queda registrada,
 *      con 0 o 10 puntos, así que no entra en el top cinco de P5.
 * En total quedan siete resultados guardados.
 */
// Los dos 90 se llaman al revés del orden alfabético (primero "zeta", luego "alfa"): así un
// desempate por alias, en vez de por orden de registro, hace fallar la prueba. No llevan
// número en el prefijo porque ese número decidiría el orden alfabético antes que el nombre.
const PARTIDAS_P5 = [
  { alias: 'P5-1 50', aciertos: 5 },
  { alias: 'P5 90 zeta', aciertos: 9 },
  { alias: 'P5 90 alfa', aciertos: 9 },
  { alias: 'P5-4 20', aciertos: 2 },
  { alias: 'P5-5 80', aciertos: 8 },
  { alias: 'P5-6 100', aciertos: 10 },
];
const TOP_ESPERADO = ['P5-6 100', 'P5 90 zeta', 'P5 90 alfa', 'P5-5 80', 'P5-1 50'];
const OPCIONES = ['A', 'B', 'C', 'D'];

const HOSTS_LOCALES = ['localhost', '127.0.0.1', '[::1]'];
const PERMISO_REMOTO = '--permitir-remoto';
const USO = `Uso: node herramientas/prueba-clasificacion.mjs <URL base de la API> [${PERMISO_REMOTO}]

  Servidor falso:  node herramientas/prueba-clasificacion.mjs http://localhost:4000/api
  La aplicación:   node herramientas/prueba-clasificacion.mjs http://localhost:3000/api

Juega la prueba P5 y GUARDA 7 resultados en el servidor indicado.
Una URL que no sea localhost solo se acepta con ${PERMISO_REMOTO}.
Cuidado: localhost:3000 escribe en el Supabase real si .env.local tiene las claves.`;

function salirConUso(motivo) {
  console.error(motivo ? `${motivo}\n\n${USO}` : USO);
  process.exit(1);
}

const argumentos = process.argv.slice(2);
if (argumentos.length === 0) salirConUso();

const opciones = argumentos.filter((texto) => texto.startsWith('--'));
const direcciones = argumentos.filter((texto) => !texto.startsWith('--'));
if (opciones.some((opcion) => opcion !== PERMISO_REMOTO)) salirConUso('Opción desconocida.');
if (direcciones.length !== 1 || !URL.canParse(direcciones[0])) salirConUso('Indica una sola URL base válida.');

const direccion = new URL(direcciones[0]);
if (!['http:', 'https:'].includes(direccion.protocol)) salirConUso('La URL debe empezar por http:// o https://.');
if (!HOSTS_LOCALES.includes(direccion.hostname) && !opciones.includes(PERMISO_REMOTO)) {
  salirConUso(`"${direccion.hostname}" no es localhost: no se ejecuta sin ${PERMISO_REMOTO}.`);
}
const urlBase = direccion.href.replace(/\/+$/, '');
const correctas = new Map(); // idPregunta -> opción correcta, según el servidor.

async function pedir(ruta, cuerpo) {
  const respuesta = await fetch(`${urlBase}${ruta}`, cuerpo && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos) {
    throw new Error(`${ruta}: HTTP ${respuesta.status} ${datos?.error?.code ?? ''} ${datos?.error?.message ?? ''}`);
  }
  return datos;
}

/** Juega desde la primera pregunta hasta `hasta` y devuelve la última respuesta. */
async function jugar(alias, elegir, hasta = 10) {
  const partida = await pedir('/games', { alias });
  let pregunta = partida.question;
  let respuesta;
  while (pregunta && pregunta.position <= hasta) {
    respuesta = await pedir(`/games/${partida.gameId}/answers`, {
      questionId: pregunta.id, selectedOptionId: elegir(pregunta),
    });
    correctas.set(pregunta.id, respuesta.correctOptionId);
    pregunta = respuesta.nextQuestion;
  }
  return respuesta;
}

const incorrecta = (idPregunta) => OPCIONES.find((opcion) => opcion !== correctas.get(idPregunta));

async function principal() {
  console.log(`Prueba P5 contra ${urlBase}`);
  await jugar('P5 aprendizaje', () => 'A', 9);
  const calibracion = await jugar('P5 calibracion', ({ id }) => (correctas.has(id) ? incorrecta(id) : 'A'));
  console.log(`Calibración registrada con ${calibracion.result.score} puntos.`);

  for (const { alias, aciertos } of PARTIDAS_P5) {
    const { result } = await jugar(alias, ({ id, position }) => (
      position <= aciertos ? correctas.get(id) : incorrecta(id)
    ));
    console.log(`Registrada ${alias}: ${result.score} puntos`);
    if (result.score !== aciertos * 10) {
      throw new Error(`Se esperaban ${aciertos * 10} puntos en ${alias}.`);
    }
  }

  const { items } = await pedir('/leaderboard?limit=5');
  console.log('\nClasificación devuelta por el servidor:');
  console.table(items.map(({ rank, alias, score, correctCount, finishedAt }) => (
    { rank, alias, score, correctCount, finishedAt }
  )));

  const coincide = items.map((item) => item.alias).join('|') === TOP_ESPERADO.join('|');
  console.log(coincide
    ? 'P5 CORRECTA: 100, 90, 90, 80, 50, y entre los 90 va primero la registrada antes ("zeta").'
    : 'La lista NO coincide con la esperada de P5. Si ya había partidas guardadas, es normal que\n'
      + 'aparezcan: P5 supone un historial vacío. Revisa el orden de las filas "P5" a mano.');
  process.exitCode = coincide ? 0 : 2;
}

principal().catch((error) => {
  console.error(`La prueba se detuvo: ${error.message}`);
  process.exitCode = 1;
});
