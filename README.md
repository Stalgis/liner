# Liner

Descubrimiento musical diario: usando tus datos de Spotify, Liner te propone cada día un álbum que probablemente no conocés — y te cuenta la historia detrás (como las viejas *liner notes*) antes de darle play.

React + TypeScript + Vite en el frontend, con un backend Express que habla con la API de Claude.

## Setup

Necesitás **Node 18+**, una app de **Spotify** y una **API key de Anthropic**.

### 1. Crear la app de Spotify

En [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) → **Create app**:

- **Redirect URIs** (exactas, agregá las que uses):
  - Local: `http://127.0.0.1:5173/callback` — tiene que ser `127.0.0.1`, no `localhost`.
  - Producción (Vercel): `https://tu-dominio.vercel.app/callback`
- Marcá **Web API**.
- Copiá el **Client ID**.
- En **User Management**, agregá el email de cada cuenta de Spotify que vaya a usar la app. La app está en Development Mode: **solo entran las cuentas registradas ahí**.

### 2. API key de Anthropic

Generá una en [console.anthropic.com](https://console.anthropic.com/settings/keys) (necesita saldo/crédito). Poné también un **límite de gasto mensual** en la consola: es la red de seguridad si algo falla.

### 3. Supabase (límites diarios)

Liner limita las **Generaciones** (cada Descubrimiento del día nuevo armado con Claude) a **5 por usuario y 100 en total por día** (UTC), para que nadie pueda gastar tus créditos de Anthropic sin control. Los contadores viven en Supabase.

1. Creá un proyecto en [supabase.com](https://supabase.com/dashboard).
2. Aplicá las migraciones de `supabase/migrations/`: pegá cada archivo en el **SQL Editor** del proyecto, en orden (o usá `supabase db push` con la CLI).
3. En **Project Settings → API Keys**, copiá la URL del proyecto y la clave **secreta**.

En local podés saltear este paso: sin Supabase, los límites se cuentan en memoria. En Vercel es obligatorio: sin Supabase, la app no genera nada.

### 4. Variables de entorno

```bash
cp .env.example .env
```

Completá `.env` con tu `VITE_SPOTIFY_CLIENT_ID`, tu `ANTHROPIC_API_KEY` y, si configuraste Supabase, `SUPABASE_URL` y `SUPABASE_SECRET_KEY`. El `.env` no se versiona (está en `.gitignore`). En Vercel, cargá las mismas variables (salvo las que quieras dejar solo en local) en **Settings → Environment Variables**.

### 5. Instalar y correr

```bash
npm install
npm start
```

Abrí [http://127.0.0.1:5173](http://127.0.0.1:5173) — usá `127.0.0.1`, **no** `localhost` (lo exige el login de Spotify).

## Scripts

| Command           | Description                                  |
| ----------------- | -------------------------------------------- |
| `npm start`       | Frontend + backend juntos (Vite + Express)   |
| `npm run dev`     | Solo el frontend (Vite)                      |
| `npm run server`  | Solo el backend (Express → API de Claude)    |
| `npm run build`   | Type-check and build                         |
| `npm run preview` | Preview production build                     |
| `npm run lint`    | Run Oxlint                                   |
| `npm test`        | Tests del Descubrimiento del día (sin red)   |

## Project structure

```
server/            # Backend Express (habla con la API de Claude)
└── index.js
src/
├── components/    # UI + componentes shadcn (en ui/)
├── screen/        # Pantallas: Landing y su landing/ (hero animado)
├── hooks/         # Custom React hooks (useSpotifyAuth)
├── lib/           # OAuth de Spotify + helpers
├── types/         # Tipos TypeScript compartidos
├── App.tsx        # Componente raíz
├── main.tsx       # Entry point
└── app.css        # Estilos globales + tema (Tailwind v4)
```
