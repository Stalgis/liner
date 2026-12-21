# Lecciones aprendidas

Problemas reales que encontramos en Liner y la regla que sale de cada uno, para no repetirlos. Antes de tocar el área, leé su sección. Sumá una entrada cada vez que un bug o una revisión deje una lección.

## Errores que el usuario no ve

- **Un `catch` que solo hace `console.error` es un bug.** El OAuth de Spotify corre en el navegador: cuando `/v1/me` daba 403 (cuenta fuera de User Management en Development Mode), la app volvía a «Conectá tu Spotify» sin aviso y Vercel no registraba nada (PR #20). Regla: todo error que corta un flujo del usuario se muestra con su motivo y una acción.
- **Nunca mostrar texto crudo de errores.** «Error 504», un `SyntaxError` de `res.json()` o «Claude rechazó la solicitud» no son mensajes de producto. Regla: mapear status y errores a texto en español con una acción; el detalle va al log.
- **No confundir bugs con falta de red.** Mostrar «sin conexión» ante cualquier `TypeError` esconde bugs de programación. Regla: marcar solo las fallas de `fetch` como error de red.

## Servicios externos (Claude, Spotify, Supabase)

- **Los valores por defecto del SDK de Anthropic no entran en serverless.** Por defecto tiene 10 min de timeout y 2 reintentos, y Vercel corta a los 60 s. Si la función se corta, `slot.finish()` no llega a correr y la Generación queda `en_curso`, consumiendo cupo. Regla: configurar siempre `timeout` y `maxRetries`, pasar un `signal` con presupuesto total menor que `maxDuration` y cerrar la Generación en un `finally`.
- **Todo `fetch` externo lleva timeout** (`AbortSignal.timeout`). Todavía faltan en `liner-auth.js`, `discoteca.js` y `generation-limits.js` (supabase-js sin timeout).
- **`Promise.all` sobre pedidos independientes: alcanza un fallo para que falle todo.** Regla: usar `Promise.allSettled` y fallar solo si fallan todos.
- **La salida de Claude es input no confiable.** Validar el esquema (campos, tipos, largo) antes de guardar o mostrar, quedarse solo con las claves conocidas y respetar las columnas `not null` de la base.
- **Un 429 de Spotify no es un error genérico.** Regla: leer `Retry-After` y reintentar una vez si la espera es corta; si no, mostrar un mensaje específico.
- **El token de Spotify dura 1 h.** Hay que guardar el `refresh_token` y renovar antes de que venza; si la renovación falla, el botón tiene que decir «Reconectar», no «Reintentar».

## Seguridad

- **Datos personales en el navegador:** al cerrar sesión, o al cambiar de usuario, borrar el disco del día, el historial y los tokens de Spotify (`clearPersonalData`). Una compu compartida no puede heredar la cuenta de otro.
- **URLs que vienen de afuera (Spotify, Claude, la base):** pasar por `safeHttpsUrl` antes de usarlas en `href` o `src`.
- **Datos del usuario que van al prompt de Claude:** van entre delimitadores y el system prompt aclara que son datos, no instrucciones.
- **Abuso de costos:** mientras cualquiera pueda crear cuenta con un magic link, el tope global de Generaciones se puede agotar con cuentas descartables. Ver la auditoría del 2026-12-19 (SEC-01, SEC-02, SEC-03).

## Trabajo con varios agentes

- **Un worktree y una rama por agente, con archivos asignados que no se pisen.** `src/App.tsx` y `server/test-support/fake-network.js` son los puntos donde más se choca.
- **Los tests nuevos llevan un sufijo de tema** (`spotify-app.token.test.js`): dos ramas que crean el mismo archivo chocan al mergear.
- **Antes de dar algo por bueno, juntar todas las ramas en una rama de integración** y correr test, tsc, lint y build: cada rama pasa sola y pueden romperse juntas.
- **Los archivos de test de `api/` van en `server/`:** Vercel publica como endpoint cualquier archivo que esté en `api/`.
