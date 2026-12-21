# Coding standards

Reglas de criterio para revisar cambios. Lo mecánico ya lo chequea `npm run lint`, `npm test`, `npm run build` y `scripts/check-migrations.mjs` (todo corre en `.github/workflows/check.yml`).

## Endpoints (`api/`, `server/`)

- **Identidad del token, nunca del pedido.** El usuario sale de `verifyLinerToken` (`server/liner-auth.js`). Un `userId` que llega en el body, la query o un header es dato del cliente, no identidad.
- **Autenticación primero.** Verificar el token antes del cache, de Claude, de Spotify y de Supabase. Un cache consultado antes de autenticar responde a cualquiera.
- **Todo lo que cuesta plata pasa por el límite.** Cada llamada a Claude va dentro de `limitedGeneration` (`server/daily-core.js`), anotada a nombre del usuario de Liner.
- **Errores genéricos hacia afuera.** El cliente recibe un mensaje fijo en español con su status; el detalle (stack, respuesta de Spotify o Anthropic) va solo a `console.error`.
- **Entrada acotada.** Listas y textos que vienen del cliente se recortan en largo y cantidad antes de llegar a un prompt.
- **Secretos solo en el servidor.** Las `VITE_*` llegan al navegador: solo valores públicos. Lo secreto se lee con `process.env` en `server/` o `api/`.

## Base de datos (`supabase/migrations/`)

- Tabla nueva: RLS activado y `GRANT` explícitos por rol. Las funciones que solo usa el servidor revocan `EXECUTE` a `public`, `anon` y `authenticated`.
