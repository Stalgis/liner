// Backend Express: server de DESARROLLO LOCAL. Vite (5173) proxya /api aquí.
// En producción (Vercel) el mismo endpoint lo sirve api/daily.js.
// Ambos comparten la lógica de server/daily-core.js — el ÚNICO lugar con la
// llamada a Claude, donde vive la ANTHROPIC_API_KEY.

// Primero que todo: carga el .env antes de que se evalúe daily-core.js.
import './env.js'

import express from 'express'
import { generateDaily, requestTokens } from './daily-core.js'
import { searchGustos } from './gustos-core.js'

const app = express()
// Tope de tamaño del body (lo normal es ~2 KB): nadie manda megas al prompt.
app.use(express.json({ limit: '50kb' }))

app.post('/api/daily', async (req, res) => {
  const { status, body } = await generateDaily(
    req.body,
    requestTokens(req.headers),
  )
  res.status(status).json(body)
})

// Búsqueda de artistas y álbumes para elegir los Gustos.
app.get('/api/buscar', async (req, res) => {
  const { status, body } = await searchGustos(
    { q: req.query.q, tipo: req.query.tipo },
    requestTokens(req.headers),
  )
  res.status(status).json(body)
})

// JSON mal formado o body demasiado grande: respondemos un error en JSON en
// vez de la página de error de Express (que muestra el stack y rutas locales).
app.use((err, _req, res, _next) => {
  res.status(err.status ?? 400).json({ error: 'Pedido inválido.' })
})

// Solo 127.0.0.1: el server usa tu ANTHROPIC_API_KEY, así que no lo
// exponemos al resto de la red (Wi-Fi compartida, etc.).
const HOST = '127.0.0.1'
const PORT = 3001
app.listen(PORT, HOST, () => {
  console.log(`✅ API de Liner escuchando en http://${HOST}:${PORT}`)
})
