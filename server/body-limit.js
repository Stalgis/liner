// Tope de tamaño del body para las funciones de Vercel (api/). En local,
// express.json({ limit: '50kb' }) ya corta los pedidos grandes; en Vercel el
// límite propio es de 4,5 MB y req.body se parsea entero al leerlo. Con este
// chequeo, un pedido gigante se rechaza ANTES de parsear nada.

// 50 kb, igual que en server/index.js (Express cuenta 1 kb = 1024 bytes).
export const MAX_BODY_BYTES = 50 * 1024

// ¿El pedido declara un body más grande que el tope? Decide solo por el
// header Content-Length. Si no viene (o no es un número) no podemos saberlo
// sin leer el body: en ese caso decide el límite de la plataforma.
export function bodyTooLarge(headers, maxBytes = MAX_BODY_BYTES) {
  const declared = Number(headers?.['content-length'])
  return Number.isFinite(declared) && declared > maxBytes
}
