// Función serverless de Vercel: sirve POST /api/daily en producción.
// Vercel detecta esta carpeta api/ y expone cada archivo como un endpoint.
// La ANTHROPIC_API_KEY se toma de las Environment Variables del proyecto en
// Vercel (NO del .env local, que no se sube).
import { generateDaily, requestTokens } from '../server/daily-core.js'
import { bodyTooLarge } from '../server/body-limit.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  // Antes de tocar req.body (que Vercel parsea entero al leerlo): un pedido
  // de más de 50 kb no es de Liner, lo cortamos con un 413.
  if (bodyTooLarge(req.headers)) {
    return res.status(413).json({ error: 'El pedido es demasiado grande.' })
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
    requestTokens(req.headers),
  )
  return res.status(status).json(body)
}
