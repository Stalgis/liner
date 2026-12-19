// Solo dejamos pasar URLs https. Las tapas y los links a Spotify los escribe
// el backend (o vienen guardados en el navegador), pero igual: una URL
// `javascript:` en un href, o algo raro en un src, sería un agujero.
// Lógica pura, sin import.meta.env: se prueba con node --test.
export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}
