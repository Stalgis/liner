// Lógica pura de accesibilidad (sin React ni DOM) para poder probarla con
// `node --test`. Los componentes la usan para decidir *a dónde* va el foco;
// después son ellos los que llaman a `.focus()`.

// Navegación con teclado dentro de una lista de opciones (por ejemplo, los
// items de un menú). Recibe la tecla y devuelve el índice que tiene que
// quedar enfocado, o `null` si la tecla no es de navegación (así el componente
// sabe que no tiene que hacer nada ni llamar a preventDefault).
//
// - Flecha abajo / arriba: siguiente / anterior, y da la vuelta en los bordes.
// - Home / End: primero / último.
// - `current` puede ser -1 cuando el foco todavía no está en ningún item.
export function nextIndex(
  key: string,
  current: number,
  length: number,
): number | null {
  if (length <= 0) return null
  switch (key) {
    case 'ArrowDown':
      return current < 0 ? 0 : (current + 1) % length
    case 'ArrowUp':
      return current < 0 ? length - 1 : (current - 1 + length) % length
    case 'Home':
      return 0
    case 'End':
      return length - 1
    default:
      return null
  }
}

// Al sacar un elemento de una lista, ¿a cuál le pasamos el foco? Al que
// queda en su lugar (el siguiente); si era el último, al anterior; si no
// queda ninguno, `null` (y el componente lo manda a otro lado, por ejemplo
// al buscador). Así el foco nunca se pierde en el <body>.
export function focusAfterRemoval<T>(ids: readonly T[], removed: T): T | null {
  const i = ids.indexOf(removed)
  if (i === -1) return null
  if (i + 1 < ids.length) return ids[i + 1]
  if (i > 0) return ids[i - 1]
  return null
}

// Un registro de acciones en curso, por clave. Sirve para ignorar el doble
// clic: `start` devuelve false si esa clave ya estaba en curso.
//
// Es un objeto común (no estado de React) a propósito: el estado de React se
// actualiza en el próximo render, y dos clics seguidos pueden llegar antes.
// Este registro se entera al instante.
export function createPendingSet<K>() {
  const keys = new Set<K>()
  return {
    start(key: K): boolean {
      if (keys.has(key)) return false
      keys.add(key)
      return true
    },
    finish(key: K) {
      keys.delete(key)
    },
    has(key: K): boolean {
      return keys.has(key)
    },
  }
}

// El texto que escucha un lector de pantalla sobre la búsqueda de Gustos.
// Vacío cuando no hay nada que anunciar (sin texto en el buscador).
export function searchStatus({
  query,
  searching,
  count,
  error,
}: {
  query: string
  searching: boolean
  count: number
  error: boolean
}): string {
  if (!query.trim() || error) return ''
  if (searching) return 'Buscando…'
  if (count === 0) return 'No encontramos nada con eso.'
  return count === 1 ? '1 resultado.' : `${count} resultados.`
}
