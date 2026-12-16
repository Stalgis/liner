// Función serverless de Vercel: sirve GET /api/buscar en producción (la
// búsqueda de artistas y álbumes para elegir los Gustos).
// Usa SPOTIFY_CLIENT_SECRET de las Environment Variables de Vercel.
import { requestTokens } from '../server/daily-core.js'
import { searchGustos } from '../server/gustos-core.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Método no permitido' })
  }
  const { status, body } = await searchGustos(
    { q: req.query.q, tipo: req.query.tipo },
    requestTokens(req.headers),
  )
  return res.status(status).json(body)
}
