# Pruebas de aceptación P1–P7

Se ejecutan contra Supabase real. Lo probado con la API falsa no cuenta como evidencia.

La descripción y el resultado esperado son los de [REQUISITOS.md](REQUISITOS.md). Los pasos concretan cada caso sobre las pantallas actuales.

| ID | Descripción | Pasos | Resultado esperado | Resultado obtenido | Evidencia (captura) | Estado |
|---|---|---|---|---|---|---|
| P1 | Iniciar con alias vacío, espacios, uno y 21 caracteres; luego con longitud válida y espacios externos. | En `/`, pulsar «¡Hágale, a jugar!» con el campo vacío, con solo espacios, con 1 carácter y con 21. Después, con un alias válido rodeado de espacios. | Rechazos claros para valores inválidos; normalización y comienzo para válido. | — | — | Pendiente |
| P2 | Intentar avanzar sin seleccionar; responder una pregunta correctamente y confirmar repetidamente. | En una partida, pulsar «Confirmar» sin marcar opción. Marcar la correcta y pulsar «Confirmar» varias veces seguidas. | No avanza sin selección; la pregunta queda bloqueada tras confirmar y suma una sola vez. | — | — | Pendiente |
| P3 | Finalizar con siete aciertos y tres errores. | Contestar las diez preguntas con siete correctas y tres incorrectas. Revisar la tabla `game_results`. | Resumen 7/3/70 y un único registro persistido. | — | — | Pendiente |
| P4 | Jugar otra partida y responder todo mal. | En el resultado, pulsar «Echar otra ronda» y fallar las diez. Abrir «Ver clasificación». | Nueva partida comienza en cero, termina en 0 puntos y conserva el registro anterior. | — | — | Pendiente |
| P5 | Con historial preparado de 50, 90, 90, 20, 80 y 100. | Partir de un historial vacío y ejecutar la herramienta descrita abajo, o jugar las seis partidas en ese orden. Abrir `/leaderboard`. | Se muestran 100, 90, 90, 80 y 50; desempate por registro anterior. | — | — | Pendiente |
| P6 | Ejecutar con historial inicialmente vacío. | Sin resultados guardados, abrir la aplicación y `/leaderboard`; terminar una partida y volver a la clasificación. | La aplicación abre; termina partida y guarda el primer registro. | — | — | Pendiente |
| P7 | Simular fallo de lectura o escritura en entorno de prueba. | **Por confirmar.** Propuesta: en un entorno local, apuntar `SUPABASE_URL` a una dirección inaccesible, reiniciar `npm run dev`, abrir `/leaderboard` e intentar iniciar una partida; luego restaurar el valor y revisar que el historial siga igual. | Mensaje comprensible, sin falso éxito ni borrado del historial existente. | — | — | Pendiente |

## Herramienta para P5

`herramientas/prueba-clasificacion.mjs` juega las seis partidas por HTTP contra la URL de la API que reciba:

```powershell
node herramientas/prueba-clasificacion.mjs http://localhost:3000/api
```

- **Escribe datos reales:** guarda siete resultados (los seis de P5 y una partida de calibración de 0 o 10 puntos).
- Una URL que no sea `localhost` exige `--permitir-remoto`.
- Los dos 90 se llaman `P5 90 zeta` (registrado primero) y `P5 90 alfa`; debe aparecer antes `zeta`.
- Si el historial no está vacío, revisar el orden a mano.
