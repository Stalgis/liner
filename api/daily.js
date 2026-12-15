// Función serverless de Vercel: sirve POST /api/daily en producción.
// Vercel detecta esta carpeta api/ y expone cada archivo como un endpoint.
// La ANTHROPIC_API_KEY se toma de las Environment Variables del proyecto en
// Vercel (NO del .env local, que no se sube).
import { bearerToken, generateDaily } from '../server/daily-core.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  // Vercel parsea el JSON del body al leer req.body, y tira un error si no
  // es JSON válido: lo convertimos en un 400 sin detalles internos.
  let input
  try {
    input = req.body
  } catch {
    return res.status(400).json({ error: 'Pedido inválido.' })
  }

  const { status, body } = await generateDaily(
    input,
    bearerToken(req.headers.authorization),
  )
  return res.status(status).json(body)
}
