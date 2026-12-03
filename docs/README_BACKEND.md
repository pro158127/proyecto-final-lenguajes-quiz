# Backend del Reto Quiz

## Propósito

El backend es la capa de servidor de la trivia de cultura general e historia de Colombia. Está construido con Route Handlers de Next.js en runtime Node.js; aplica las reglas del juego, expone la API para el frontend y usa Supabase para guardar partidas y consultar la clasificación.

El navegador no se conecta directamente a Supabase ni decide el puntaje. La respuesta correcta solo se devuelve después de confirmar una opción válida.

## Arquitectura

```text
Frontend
  -> app/api/                 Route Handlers HTTP
  -> src/server/games/        Casos de uso de partidas
  -> src/domain/              Reglas, validaciones y entidades
  -> src/server/repositories/ Lectura y escritura en Supabase
  -> Supabase                 Sesiones y resultados
```

- `app/api/`: endpoints HTTP y conversión de errores a respuestas JSON.
- `src/domain/`: validación del alias, preguntas, secuencia, respuestas únicas y cálculo del resultado.
- `src/server/games/`: inicia, recupera y actualiza partidas.
- `src/server/leaderboard/`: valida el límite y solicita los mejores resultados.
- `src/server/repositories/`: encapsula consultas y operaciones de Supabase.
- `src/server/supabase.js`: crea de forma diferida el cliente privilegiado para uso del servidor.
- `src/server/supabase-config.js`: valida la configuración necesaria antes de crear el cliente.
- `supabase/migrations/`: esquema y operación transaccional para registrar respuestas.

## API disponible

Los contratos completos de request, response y errores están en [CONTRATOS_API.md](CONTRATOS_API.md).

| Método y ruta | Función |
|---|---|
| `POST /api/games` | Valida el alias y crea una partida nueva. |
| `GET /api/games/{gameId}` | Recupera el avance o el resultado de una partida. |
| `POST /api/games/{gameId}/answers` | Valida y registra la respuesta vigente; devuelve feedback y, al terminar, el resultado. |
| `GET /api/leaderboard?limit=5` | Devuelve hasta cinco resultados ordenados por puntaje y orden de registro. |

Las respuestas son JSON y llevan `Cache-Control: no-store`. Los fallos de almacenamiento se informan como errores; no se convierten en resultados exitosos ni en una clasificación vacía.

## Panel provisional de prueba

La ruta `/diagnostico`, habilitada solo con `HABILITAR_DIAGNOSTICO=1`, sirve temporalmente para comprobar el backend local o desplegado: crea una partida, la recupera, permite enviar las diez respuestas, consultar el resultado guardado y leer los cinco mejores resultados. Usa `fetch` al mismo origen y no necesita ni expone credenciales de Supabase en el navegador. Cada prueba que se inicia crea una sesión real; si se completan las diez preguntas, también agrega un resultado a la clasificación. Esta herramienta no reemplaza las pantallas finales del juego.

## Configuración local

Requisitos: Node.js 22 y un proyecto Supabase. Se pide Node 22 porque la integración continua usa esa versión y `@supabase/supabase-js` la requiere.

1. Instala dependencias con `npm ci`.
2. Copia `.env.example` a `.env.local`.
3. Configura `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`.
4. Aplica en el proyecto Supabase, en orden, `supabase/migrations/20261121000000_quiz_schema.sql` y después `supabase/migrations/20261203000000_add_avatar_id_to_game_sessions.sql`.
5. Ejecuta `supabase/verify_quiz_schema.sql` en el SQL Editor de Supabase para comprobar tablas, columnas, RLS, restricciones e `apply_game_answer`.
6. Inicia la aplicación con `npm run dev`.

La clave `service_role` es secreta: úsala solo en el servidor, no la pongas en variables `NEXT_PUBLIC_*`, no la incluyas en el código y no la subas al repositorio. Para desplegar, configura ambas variables en el entorno de Vercel.

## Primera entrega backend: configuración de Supabase

Se agregó `getSupabaseConfig()` en `src/server/supabase-config.js`. Esta función:

- Recorta espacios alrededor de las variables de entorno.
- Rechaza la configuración si falta `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY`.
- Valida que la URL sea válida y use HTTP o HTTPS.
- Devuelve la URL y la clave para que `src/server/supabase.js` cree el cliente.

`getSupabase()` utiliza esta validación antes de inicializar el cliente, conserva la inicialización diferida y desactiva la persistencia/renovación de sesión del SDK, como corresponde al cliente de servidor. Así, una configuración inválida falla explícitamente cuando se intenta usar Supabase.

Se añadieron pruebas unitarias en `tests/unit/supabase-config.test.js` para la limpieza de espacios, variables faltantes, URLs inválidas y esquemas no permitidos. Estas pruebas no requieren conectarse a un proyecto Supabase ni utilizan credenciales reales.

## Segunda entrega backend: esquema y permisos

La migración `supabase/migrations/20261121000000_quiz_schema.sql` define las tablas de sesiones y resultados, restricciones de puntaje y alias, el índice de clasificación y la función transaccional `apply_game_answer`. Activa RLS en ambas tablas, revoca el acceso directo de `public`, `anon` y `authenticated`, concede a `service_role` solo los permisos requeridos y restringe la ejecución de la función al backend.

Se agregó `supabase/verify_quiz_schema.sql` como verificación de solo lectura para ejecutar después de aplicar la migración. Comprueba las tablas y columnas requeridas, RLS y ausencia de políticas o permisos directos para `public`, `anon` o `authenticated`, los permisos mínimos de `service_role`, unicidad de `game_results.game_id`, índice de clasificación y configuración/permisos de la función. Si una condición no se cumple, la verificación termina con una excepción descriptiva.

El 2 de diciembre de 2026 se aplicó la migración en el proyecto Supabase del equipo y el verificador terminó con `Success. No rows returned`. También se comprobó el recorrido local de creación y recuperación de una sesión: `POST /api/games` respondió `201`, `GET /api/games/{gameId}` respondió `200` y el registro quedó persistido en `game_sessions`. Ese smoke test real no cubrió finalización, idempotencia, expiración ni clasificación; las pruebas automatizadas siguientes cubren el ciclo de vida mediante un doble aislado.

`tests/api/game-lifecycle.test.js` usa un doble aislado del cliente Supabase para comprobar creación/recuperación, diez respuestas, resultado final único, reintentos idénticos, expiración, orden y límite de la clasificación, lista vacía y fallos de lectura/escritura. No realiza escrituras remotas. Las comprobaciones contra Supabase real confirmadas hasta ahora son creación/recuperación, una respuesta y consulta de clasificación; no se ha completado una partida real para evitar insertar datos de prueba en el ranking.

## Verificación

```powershell
npm test
npm run build
```

En la primera entrega, `npm test` pasó con 17 pruebas y `npm run build` completó correctamente. En esta entrega, `npm test` pasó con 21 pruebas y `npm run build` completó correctamente. La suite no requiere conexión a Supabase; el verificador SQL y los smoke tests descritos son las comprobaciones realizadas contra la instancia real.

## Despliegue en Vercel

Hay un proyecto desplegado en https://proyecto-final-lenguajes-quiz.vercel.app. Para configurar y probar un despliegue:

1. Importa el repositorio en Vercel y conserva la detección automática del framework Next.js.
2. En **Settings → Environment Variables**, agrega `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` para los entornos que vayas a probar (Preview y/o Production). La clave de servicio debe permanecer como variable de servidor: sin prefijo `NEXT_PUBLIC_`, no la guardes en Git ni la compartas en chats.
3. Despliega y abre la URL asignada. En `/diagnostico` (requiere `HABILITAR_DIAGNOSTICO=1`, definida solo en Preview), crea y recupera una partida, envía respuestas si quieres verificar persistencia y pulsa **Consultar clasificación** para probar `GET /api/leaderboard?limit=5`.
4. Comprueba los estados HTTP en “Solicitudes realizadas”. Una clasificación vacía con HTTP 200 es válida; un error de almacenamiento debe permanecer visible como error.

La configuración de variables y el despliegue requieren acceso a la cuenta Vercel del equipo. No se declaran como realizados hasta validar el panel en una URL de Preview o Production.

## Plan de integración y despliegue en cuatro commits

| Commit | Alcance | Estado |
|---|---|---|
| 1. `fix(supabase): enforce least-privilege quiz schema` | Restringir permisos y añadir la verificación repetible del esquema; aplicar y verificar en Supabase. | Hecho |
| 2. `test(backend): cubrir el ciclo de vida de partidas` | Cubrir creación, recuperación, expiración, respuestas repetidas y guardado único del resultado final; corregir cualquier fallo encontrado. | Hecho: 2 pruebas API nuevas; `npm test` pasa 19/19. |
| 3. `feat(frontend): agregar panel de prueba del backend` | Crear y recuperar partidas, recorrer preguntas y verificar resultado mediante los Route Handlers existentes. | Hecho: en local POST (201), GET (200), respuesta (200) y recuperación del avance (200) confirmados. |
| 4. `feat(panel): verificar clasificación y preparar Vercel` | Consultar la clasificación desde el panel, probar orden/límite/errores y documentar el despliegue seguro. | Código, pruebas y documentación listos; queda importar/enlazar el proyecto y validar un despliegue desde la cuenta Vercel. |

El orden, límite, lista vacía y errores del ranking están cubiertos por pruebas aisladas. La consulta real a Supabase se comprobó sin resultados de prueba persistidos; el despliegue en Vercel queda pendiente de enlazar el proyecto y configurar las variables desde la cuenta del equipo.
