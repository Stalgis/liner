import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// El mostrador: la sala en penumbra, la mesa de nogal bajo la lámpara y la
// alfombra que asoma abajo. Tres planos independientes, todos decorativos
// (aria-hidden). La lámpara está fuera de cuadro, arriba a la izquierda, y
// su centro de luz cae donde va la tapa (lightX / lightY).

interface CounterProps {
  children: ReactNode
  // Dónde cae el centro de la luz, en % del ancho y px desde arriba.
  lightX?: string
  lightY?: string
  // Mostrar la alfombra bajo el borde de la mesa (al pie de la página).
  rug?: boolean
  className?: string
}

export function Counter({
  children,
  lightX = '30%',
  lightY = '360px',
  rug = true,
  className,
}: CounterProps) {
  return (
    <div
      className={cn('relative isolate flex min-h-screen flex-col overflow-hidden bg-sombra', className)}
      style={{ '--light-x': lightX, '--light-y': lightY } as CSSProperties}
    >
      {/* Fondo: cantos de discos y separadores en penumbra */}
      <Shelves />

      {/* La mesa: veta a escala real, luz de la lámpara y bordes en sombra */}
      <div
        aria-hidden="true"
        className="wood absolute inset-x-0 bottom-0 top-[136px] -z-10 sm:top-[168px]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_68%_60%_at_var(--light-x)_var(--light-y),rgb(234_182_118/0.30),rgb(234_182_118/0.08)_45%,transparent_75%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_90%_at_var(--light-x)_var(--light-y),transparent_40%,rgb(22_17_15/0.78)_100%)]" />
        {/* El canto trasero de la mesa */}
        <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-[#0e0a08] to-transparent" />
      </div>

      <div className="relative flex flex-1 flex-col">{children}</div>

      {/* El borde de la mesa y la alfombra que asoma por debajo */}
      {rug && (
        <div aria-hidden="true" className="relative">
          <div className="h-2 bg-gradient-to-b from-[#6a4029] to-[#2a1a12]" />
          <div className="h-3 bg-[#0e0a08]" />
          <div className="rug h-16 opacity-80 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        </div>
      )}
    </div>
  )
}

// Estanterías al fondo: cantos de discos de distintos grosores y algún
// separador de cartón. Dibujo propio, generado siempre igual (semilla fija),
// con poco detalle: está en penumbra.
const SPINES = buildSpines()

function Shelves() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-20 h-[200px] sm:h-[232px]">
      <svg
        className="h-full w-full"
        viewBox="0 0 1600 240"
        preserveAspectRatio="xMidYMax slice"
      >
        {SPINES.map((s, i) => (
          <rect key={i} x={s.x} y={s.y} width={s.w} height={240 - s.y} fill={s.fill} />
        ))}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-b from-sombra via-sombra/70 to-sombra/20" />
    </div>
  )
}

function buildSpines() {
  let seed = 7
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const tones = ['#2a1f19', '#33261d', '#3b2b21', '#241b16', '#46322a', '#2e2b27', '#4a2523']
  const spines: { x: number; y: number; w: number; fill: string }[] = []
  let x = 0
  let nextDivider = 140 + rand() * 160
  while (x < 1600) {
    if (x > nextDivider) {
      spines.push({ x, y: 52, w: 26, fill: '#5d4430' })
      x += 28
      nextDivider = x + 180 + rand() * 220
      continue
    }
    const w = 4 + Math.round(rand() * 7)
    spines.push({
      x,
      y: 78 + Math.round(rand() * 34),
      w,
      fill: tones[Math.floor(rand() * tones.length)],
    })
    x += w + (rand() > 0.85 ? 2 : 1)
  }
  return spines
}
