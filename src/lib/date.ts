// La fecha (AAAA-MM-DD) del día del usuario, en su zona horaria.
// El Descubrimiento del día es uno por día del USUARIO: con toISOString()
// (UTC) el día cambiaba, por ejemplo, a las 11 de la mañana en Sídney.
export function localDate(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
