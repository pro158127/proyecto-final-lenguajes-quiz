# Sabe a Colombia · Reto Quiz

Trivia web de un solo jugador sobre cultura general e historia de Colombia, proyecto final de Lenguajes de Programación. El jugador escribe un alias, responde diez preguntas de cuatro opciones, recibe un puntaje sobre 100 y consulta las cinco mejores partidas. La mascota es Frontino.

El banco (`src/data/cultura_general_colombia.json`) tiene 37 preguntas sobre historia, cultura, patrimonio y símbolos del país; cada partida usa las diez fijas de `src/data/seleccion_partida.json`. Cada acierto suma 10 puntos y cada error 0.

**Aplicación desplegada:** https://proyecto-final-lenguajes-quiz.vercel.app

## Requisitos e instalación

Node.js 22 y npm (lo requieren la integración continua y `@supabase/supabase-js`). Para guardar partidas, un proyecto Supabase.

```powershell
npm ci
```

## Variables de entorno

Copia `.env.example` como `.env.local` (si ya existe, solo edítalo). Git lo ignora.

```powershell
Copy-Item .env.example .env.local
```

| Variable | Para qué sirve | ¿Solo servidor? |
|---|---|---|
| `SUPABASE_URL` | Dirección del proyecto Supabase | Sí |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave con la que el backend lee y escribe | Sí, es secreta |
| `NEXT_PUBLIC_URL_API` | Desvía el frontend a la API falsa; se ignora en producción | No: llega al navegador. No es una clave |
| `HABILITAR_DIAGNOSTICO` | Con `1` habilita `/diagnostico` | Sí |

## Desarrollo

**Con Supabase:** aplica en orden `supabase/migrations/20261121000000_quiz_schema.sql` y después `supabase/migrations/20261203000000_add_avatar_id_to_game_sessions.sql`, verifica con `supabase/verify_quiz_schema.sql`, completa las dos variables de Supabase en `.env.local` y ejecuta lo siguiente. Cada partida completada entra a la clasificación real.

```powershell
npm run dev
```

La aplicación abre en `http://localhost:3000`.

**Con la API falsa** (sin Supabase): quita el `#` de la línea `NEXT_PUBLIC_URL_API=http://localhost:4000/api` en `.env.local`, ejecuta el servidor falso en una terminal y `npm run dev` en otra, en el puerto 3000.

```powershell
node herramientas/servidor-falso.mjs
```

Solo es para desarrollo: guarda en memoria, no se usa en producción y no sirve como evidencia de las pruebas de aceptación.

## Pruebas y compilación

```powershell
npm test
```

```powershell
npm run build
```

`npm test` usa el ejecutor de Node.js, sin navegador ni Supabase real; cubre dominio (incluidas U1–U3), lógica del cliente y rutas de la API. La compilación necesita internet para descargar la fuente Inter. `npm start` sirve la versión compilada.

**Pruebas de aceptación P1–P7:** [docs/PRUEBAS.md](docs/PRUEBAS.md).

## Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Inicio y alias |
| `/game/{gameId}` | Preguntas y retroalimentación |
| `/result/{gameId}` | Resultado y volver a jugar |
| `/leaderboard` | Cinco mejores partidas |
| `/diagnostico` | Panel de prueba del backend; apagado por defecto |

API: [docs/CONTRATOS_API.md](docs/CONTRATOS_API.md).

## Arquitectura

- **Interfaz:** `app/` y `components/` (en `app/api/` están las rutas HTTP).
- **Lógica del cliente:** `src/client/` (API, repositorio, estado y textos).
- **Backend:** `src/domain/` (reglas) y `src/server/` (servicios y acceso a Supabase).
- **Datos:** tablas `game_sessions` y `game_results`; el navegador guarda el alias y el avatar.
- **Paradigma:** clases en el dominio (`Partida`, `Question`), un reductor puro en el cliente, `async`/`await`, arreglos para datos ordenados y `Map` para búsquedas.

Detalle: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Decisiones de diseño

- **Stack:** Next.js y React, JavaScript con JSDoc, módulos CSS y Supabase.
- **Capas separadas:** las pantallas solo usan el repositorio; la lógica se prueba sin navegador.
- **El servidor manda:** valida, puntúa y guarda; la respuesta correcta llega solo después de confirmar.
- **Sin inicio de sesión:** basta identificar con un alias; las contraseñas ampliarían la superficie de ataque sin nada que proteger.

## Mejora voluntaria

**Perfil y avatares.** En la portada se escoge uno de cinco avatares junto al alias (`components/SelectorAvatar.js`).
El perfil es local, sin cuenta: se guarda en `localStorage` y aparece precargado (`src/client/repositorios/repositorio-perfil-local.js`).
Al crear la partida se envía `avatarId`, que el backend valida y guarda (`src/domain/validation.js`, `src/server/`).
La clasificación muestra el avatar de cada partida (`components/FilaClasificacion.js`); la lista admitida está en `src/client/logica/avatares.js`.

## Despliegue en Vercel

1. Importa el repositorio y conserva la detección de Next.js.
2. Agrega `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` como variables de servidor.
3. Define `HABILITAR_DIAGNOSTICO=1` **solo en Preview**, si vas a usar el panel.
4. No definas `NEXT_PUBLIC_URL_API`.

URL: https://proyecto-final-lenguajes-quiz.vercel.app · Versión de Node en Vercel: por completar.

## Seguridad

- La clave `service_role` nunca va en variables `NEXT_PUBLIC_*`, en el código ni en Git.
- El navegador no se conecta a Supabase; la migración activa RLS y limita permisos.
- `/diagnostico` habilitada permite crear datos reales a quien conozca la dirección.

## Limitaciones

- Diez preguntas fijas y en el mismo orden; sin niveles, modos ni cuentas.
- La API no devuelve la explicación de las preguntas, así que no hay dato curioso.
- La limpieza de sesiones expiradas no está definida.
- El avatar no aparece en la partida ni en el resultado, y no hay pantallas separadas de perfil.
- `package.json` aún declara `node >=20.9` (por completar).

## Equipo

- Jordan Amezquita (`@amezquitaJordan`): frontend.
- Cristian David Sánchez Mosquera (`@pro158127`): dominio, API y pruebas unitarias.
- Daniel Rueda (`@Danielrvasq`): Supabase, clasificación, pruebas P1–P7 y despliegue.

Detalle de aportes individuales: por completar.

## Más documentación

[Requisitos](docs/REQUISITOS.md) · [Interfaces del frontend](docs/FRONTEND_INTERFACES.md) · [Backend](docs/README_BACKEND.md) · [Roadmap](docs/ROADMAP.md)
