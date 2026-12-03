# Sabe a Colombia · Reto Quiz

Trivia web de un solo jugador sobre regionalismos de Colombia, proyecto final de Lenguajes de Programación. El jugador escribe un alias, responde diez preguntas de cuatro opciones, recibe un puntaje sobre 100 y consulta las cinco mejores partidas guardadas. La mascota es Frontino, un oso de anteojos.

El banco fuente tiene 37 preguntas (`src/data/regionalismos_colombia.json`). Cada partida usa las diez fijas de `src/data/seleccion_partida.json`. Cada acierto suma 10 puntos y cada error 0.

## Requisitos

- Node.js 22 y npm.
- Un proyecto Supabase propio (no hace falta para desarrollar con la API falsa).

## Instalación

```powershell
npm ci
```

## Variables de entorno

La plantilla es `.env.example`. Para desarrollo local, cópiala como `.env.local` (si ya existe, edítala; no la sobrescribas). Git ignora `.env.local`.

```powershell
Copy-Item .env.example .env.local
```

| Variable | Para qué sirve | ¿Solo servidor? |
|---|---|---|
| `SUPABASE_URL` | Dirección del proyecto Supabase. | Sí |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio con la que el backend lee y escribe en Supabase. | Sí, es secreta |
| `NEXT_PUBLIC_URL_API` | Desvía el frontend a la API falsa durante el desarrollo. Se ignora en producción. | No: el prefijo `NEXT_PUBLIC_` la hace visible en el navegador. No es una clave |
| `HABILITAR_DIAGNOSTICO` | Con el valor `1` habilita la página `/diagnostico`. Sin ella responde 404. | Sí |

## Desarrollo

### Con Supabase

1. En el proyecto Supabase, aplica `supabase/migrations/20261121000000_quiz_schema.sql`.
2. Comprueba el esquema ejecutando `supabase/verify_quiz_schema.sql` en el editor SQL.
3. En `.env.local`, completa `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, y deja comentada la línea `NEXT_PUBLIC_URL_API`.
4. Inicia la aplicación y abre `http://localhost:3000`:

```powershell
npm run dev
```

Cada partida completada queda guardada en la clasificación real.

### Con la API falsa

Sirve para desarrollar sin Supabase y sin ensuciar la clasificación real.

1. En `.env.local`, quita el `#` de la línea `NEXT_PUBLIC_URL_API=http://localhost:4000/api`.
2. En una terminal:

```powershell
node herramientas/servidor-falso.mjs
```

3. En otra terminal, inicia la aplicación con `npm run dev` y ábrela en `http://localhost:3000`. En otro puerto el servidor falso rechaza las peticiones (CORS).

Para volver a la API real, comenta la línea y reinicia `npm run dev`.

**Límites:** solo es para desarrollo; guarda todo en memoria (al reiniciarlo se borra el historial); no se usa en `npm run build` ni `npm start`; y lo que se pruebe con él no cuenta como evidencia de P1–P7.

## Pruebas y compilación

```powershell
npm test
```

```powershell
npm run build
```

```powershell
npm start
```

`npm test` usa el ejecutor integrado de Node.js, sin navegador ni conexión a Supabase. Las pruebas están en `tests/unit/` (dominio; incluye U1–U3 en `game.test.js`), `tests/unit/cliente/` (lógica del frontend) y `tests/api/` (rutas y ciclo de vida, con un doble de Supabase). La integración continua (`.github/workflows/ci.yml`) ejecuta `npm ci`, `npm test` y `npm run build` con Node 22. La compilación descarga la fuente Inter, así que necesita internet.

## Rutas de la aplicación

| Ruta | Pantalla |
|---|---|
| `/` | Inicio: alias del jugador. |
| `/game/{gameId}` | Pregunta, opciones, avance y retroalimentación. |
| `/result/{gameId}` | Resultado guardado y volver a jugar. |
| `/leaderboard` | Cinco mejores partidas. |
| `/diagnostico` | Panel de prueba del backend. Apagado salvo `HABILITAR_DIAGNOSTICO=1`. |

La API (`/api/...`) está descrita en [docs/CONTRATOS_API.md](docs/CONTRATOS_API.md).

## Arquitectura

| Carpeta | Capa | Contenido |
|---|---|---|
| `app/`, `components/` | Interfaz | Páginas y componentes React. `app/api/` contiene las rutas HTTP del backend. |
| `src/client/` | Lógica del cliente | Cliente de la API, repositorio de partidas, estado de las pantallas y textos. |
| `src/domain/` | Dominio | Reglas del juego: alias, preguntas, partida y puntaje. |
| `src/server/` | Backend y datos | Servicios, errores HTTP y repositorio de Supabase. |
| `src/data/` | Contenido | Banco de preguntas y selección fija. |
| `supabase/` | Base de datos | Migración y verificador del esquema. |
| `herramientas/` | Apoyo | API falsa y prueba de clasificación. |
| `public/` | Recursos | Imagen de Frontino. |

**Dónde quedan los datos:** en Supabase, en las tablas `game_sessions` (partidas en curso) y `game_results` (partidas terminadas). El navegador solo recuerda el alias en `sessionStorage`.

### Paradigma y estructuras

- **Orientado a objetos en el dominio:** las clases `Partida`, `Question` y `DomainError`. `Partida.answer()` devuelve una partida nueva en vez de modificar la anterior.
- **Funciones puras en el cliente:** la pantalla de juego usa un reductor (`src/client/logica/estado-partida.js`) que recibe estado y acción y devuelve el estado siguiente.
- **Asincronía:** el cliente y el backend usan promesas con `async`/`await`.
- **Colecciones:** arreglos para las preguntas, las opciones y las respuestas, porque su orden importa; `Map` para buscar preguntas por identificador.

### Decisiones de diseño

- **Stack:** Next.js (App Router) y React sobre Node.js, JavaScript con tipos JSDoc, módulos CSS, Supabase y el ejecutor de pruebas de Node.
- **Interfaz, lógica y datos separados:** las pantallas solo usan el repositorio de `src/client/repositorios/`; la lógica se prueba sin navegador.
- **El servidor manda:** valida, puntúa y guarda. La respuesta correcta llega al navegador solo después de confirmar.
- **Sin inicio de sesión:** el juego necesita identificar a quien juega (un alias), no comprobar su identidad. Un sistema de contraseñas ampliaría la superficie de ataque sin nada que proteger. Las cuentas están fuera del alcance en [docs/REQUISITOS.md](docs/REQUISITOS.md).

## Mejora voluntaria

Por definir.

## Despliegue en Vercel

1. Importa el repositorio en Vercel y conserva la detección automática de Next.js.
2. En las variables de entorno agrega `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` como variables de servidor.
3. Agrega `HABILITAR_DIAGNOSTICO=1` **solo en Preview**, y solo si vas a usar el panel.
4. No definas `NEXT_PUBLIC_URL_API`.

**URL desplegada:** por completar. **Versión de Node configurada en Vercel:** por completar.

## Seguridad

- La clave `service_role` nunca va en variables `NEXT_PUBLIC_*`, en el código ni en Git.
- El navegador no se conecta a Supabase: solo llama a las rutas `/api` de la misma aplicación.
- La migración activa RLS en las tablas y limita los permisos directos.
- `/diagnostico`, cuando está habilitada, permite crear partidas y resultados reales a quien conozca la dirección.

## Pruebas de aceptación (P1–P7)

Los casos vienen de [docs/REQUISITOS.md](docs/REQUISITOS.md). Se ejecutan contra Supabase real.

| ID | Caso | Cómo se prueba | Resultado |
|---|---|---|---|
| P1 | Alias inválido o con espacios | En `/`, iniciar con vacío, solo espacios, 1 y 21 caracteres; luego con un alias válido rodeado de espacios. Debe rechazar los primeros y recortar el último. | Pendiente |
| P2 | Sin selección y doble confirmación | Confirmar sin marcar opción; luego acertar y pulsar «Confirmar» varias veces. No avanza sin selección y suma una sola vez. | Pendiente |
| P3 | 7 aciertos y 3 errores | Terminar una partida así. Debe mostrar 7, 3 y 70, y haber un único registro en `game_results`. | Pendiente |
| P4 | Nueva partida fallando todo | Volver a jugar y fallar las diez. Empieza en cero, termina en 0 y la partida anterior se conserva. | Pendiente |
| P5 | Orden y desempate | Con el historial vacío, registrar 50, 90, 90, 20, 80 y 100 (ver abajo). Deben verse 100, 90, 90, 80 y 50, con el 90 registrado antes en primer lugar. | Pendiente |
| P6 | Historial vacío | Abrir la aplicación sin resultados, terminar una partida y comprobar que se guarda. | Pendiente |
| P7 | Fallo de lectura o escritura | En un entorno de prueba, hacer que Supabase sea inaccesible y consultar la clasificación e iniciar partida. Debe mostrar un error claro, sin anunciar éxito ni borrar el historial. | Pendiente |

Para P5 existe `herramientas/prueba-clasificacion.mjs`, que juega por HTTP contra la URL de la API que reciba:

```powershell
node herramientas/prueba-clasificacion.mjs http://localhost:3000/api
```

**Escribe datos reales:** guarda siete resultados (los seis de P5 y una partida de calibración de 0 o 10 puntos). Una URL que no sea `localhost` exige `--permitir-remoto`. Con el historial no vacío, revisa el orden a mano.

## Limitaciones

- Diez preguntas fijas, siempre en el mismo orden; no hay niveles ni modos.
- Sin cuentas: el alias no identifica de forma única a una persona.
- La API no devuelve la explicación de cada pregunta, así que no se muestra un dato curioso.
- Las sesiones incompletas expiran; la limpieza automática no está definida (ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)).
- `package.json` todavía declara `node >=20.9`, aunque la integración continua usa Node 22 (por completar).

## Equipo

- Jordan Amezquita (`@amezquitaJordan`): frontend.
- Cristian David Sánchez Mosquera (`@pro158127`): dominio, API y pruebas unitarias.
- Daniel Rueda (`@Danielrvasq`): configuración de Supabase, clasificación, pruebas manuales P1–P7 y despliegue.

**Detalle de aportes individuales:** por completar.

## Documentación

- [Requisitos](docs/REQUISITOS.md)
- [Arquitectura y módulos](docs/ARQUITECTURA.md)
- [Contratos de API](docs/CONTRATOS_API.md)
- [Interfaces del frontend](docs/FRONTEND_INTERFACES.md)
- [Documentación del backend](docs/README_BACKEND.md)
- [Roadmap](docs/ROADMAP.md)
