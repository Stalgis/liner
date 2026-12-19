// La fecha (AAAA-MM-DD) del día del usuario, en su zona horaria.
// El Descubrimiento del día es uno por día del USUARIO: con toISOString()
// (UTC) el día cambiaba, por ejemplo, a las 11 de la mañana en Sídney.
export function localDate(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Parte una fecha AAAA-MM-DD en un instante UTC, para que los cálculos de
// abajo no dependan de la zona horaria de quien corre el código.
function utcDay(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

// El número de catálogo de un Descubrimiento del día, como la matriz impresa
// en el lomo de un disco: LN · año · día del año (001 a 366).
// Sale solo de la fecha: es el mismo para todos los que lo miren ese día.
export function catalogNumber(date: string): string {
  const day = utcDay(date)
  const jan1 = Date.UTC(day.getUTCFullYear(), 0, 1)
  const dayOfYear = Math.round((day.getTime() - jan1) / 86_400_000) + 1
  return `LN·${day.getUTCFullYear()}·${String(dayOfYear).padStart(3, '0')}`
}

// El título de la página del día: "Miércoles 16 de diciembre".
export function dayHeading(date: string): string {
  const text = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
    .format(utcDay(date))
    .replace(',', '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Cuánto falta para la próxima medianoche del usuario, en milisegundos.
// Se arma con la fecha local de mañana a las 0:00 (no sumando 24 h), así los
// días con cambio de horario de 23 o 25 horas también dan bien.
export function msUntilMidnight(now: Date = new Date()): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return midnight.getTime() - now.getTime()
}

// El tiempo restante en palabras, para el pie de la hoja: "faltan 5 h 12 min".
// Redondea los minutos hacia arriba: a las 23:59:30 todavía "falta 1 min",
// nunca "0 min".
export function untilMidnightText(now: Date = new Date()): string {
  const total = Math.max(1, Math.ceil(msUntilMidnight(now) / 60_000))
  const h = Math.floor(total / 60)
  const m = total % 60
  const parts = [h > 0 ? `${h} h` : '', m > 0 ? `${m} min` : ''].filter(Boolean)
  const verb = h === 0 && m === 1 ? 'falta' : 'faltan'
  return `${verb} ${parts.join(' ')}`
}
