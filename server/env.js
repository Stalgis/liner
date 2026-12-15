// Carga las variables de entorno del server de desarrollo local.
// Tiene que ser un módulo aparte e importarse PRIMERO en server/index.js:
// en ES modules los imports se evalúan antes que el resto del archivo, así que
// un dotenv.config() escrito en index.js corre DESPUÉS de que daily-core.js
// ya creó el cliente de Anthropic (sin API key).
import dotenv from 'dotenv'

// Cargamos primero .env.local (gitignored) y luego .env.
dotenv.config({ path: ['.env.local', '.env'] })
