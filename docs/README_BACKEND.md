# Backend del Reto Quiz

## Propósito

El backend es la capa de servidor de la trivia de regionalismos colombianos. Está construido con Route Handlers de Next.js en runtime Node.js; aplica las reglas del juego, expone la API para el frontend y usa Supabase para guardar partidas y consultar la clasificación.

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

## Configuración local

Requisitos: Node.js 20.9 o superior y un proyecto Supabase.

1. Instala dependencias con `npm ci`.
2. Copia `.env.example` a `.env.local`.
3. Configura `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`.
4. Aplica `supabase/migrations/20261121000000_quiz_schema.sql` en el proyecto Supabase.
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

La migración `supabase/migrations/20261121000000_quiz_schema.sql` define las tablas de sesiones y resultados, restricciones de puntaje y alias, el índice de clasificación y la función transaccional `apply_game_answer`. Activa RLS en ambas tablas y restringe la ejecución de esa función a `service_role`; las llamadas privilegiadas se realizan únicamente desde el backend.

Se agregó `supabase/verify_quiz_schema.sql` como verificación de solo lectura para ejecutar después de aplicar la migración. Comprueba las tablas y columnas requeridas, RLS y ausencia de políticas o permisos directos para `public`, `anon` o `authenticated`, los permisos mínimos de `service_role`, unicidad de `game_results.game_id`, índice de clasificación y configuración/permisos de la función. Si una condición no se cumple, la verificación termina con una excepción descriptiva.

Esta entrega prepara una comprobación repetible, pero no aplica ni certifica el esquema de una instancia remota: para eso hay que ejecutar la migración y el verificador con acceso al proyecto Supabase del equipo.

## Verificación

```powershell
npm test
npm run build
```

En la primera entrega, `npm test` pasó con 17 pruebas y `npm run build` completó correctamente. Esto verifica el código y la compilación, pero no sustituye la comprobación de conexión contra el proyecto Supabase real.

## Siguientes entregas planificadas

1. Comprobar persistencia, recuperación y expiración de sesiones.
2. Verificar respuestas idempotentes y guardado único del resultado final.
3. Comprobar la clasificación: top cinco, desempates, lista vacía y fallos de lectura.
4. Ejecutar y registrar las pruebas de aceptación P1–P7 y preparar la configuración de despliegue.

La comprobación remota del esquema también queda pendiente hasta ejecutar ambos archivos SQL en el proyecto Supabase del equipo. Las entregas siguientes describen trabajo pendiente y no implican que la base de datos real ya haya sido configurada o probada.
