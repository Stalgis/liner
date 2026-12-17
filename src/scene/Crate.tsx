import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'

// La batea: una caja de madera vista apenas desde arriba, con fundas paradas
// que alguien hojea por vos. Ocupa la caja de su padre (del tamaño de una
// funda) y se dibuja en dos planos, para que la funda elegida, que vive
// afuera, pueda quedar en el medio:
//   - atrás (z-10): el fondo y los laterales de la caja y las fundas paradas,
//     cada una un poco más arriba y más chica cuanto más al fondo;
//   - adelante (z-30): las fundas ya hojeadas, inclinadas hacia vos, y el
//     frente de la caja con su manija, que tapa el tercio de abajo.
//
// Hojear = la funda de adelante bascula sobre su borde inferior hacia el
// lector. Las fundas son gráficas propias (tipografía de imprenta, collage,
// grabado, una "foto" de atardecer): no son discos reales ni recomendaciones.

const COUNT = 7
const LEANED = 2 // fundas ya hojeadas, apoyadas hacia adelante
export const CRATE_STEP = 2.3 // % que sube cada funda hacia el fondo
const EASE = [0.22, 1, 0.36, 1] as const

interface CrateProps {
  // Se hojea. Si es false queda quieta (error, movimiento reducido o pausa).
  flipping: boolean
  // Se encontró el disco: una última hojeada y la de adelante desaparece,
  // porque su lugar lo ocupa la funda elegida (que se dibuja afuera).
  found: boolean
  // La elegida ya salió: la batea pierde protagonismo y se apaga.
  leaving: boolean
}

export function Crate({ flipping, found, leaving }: CrateProps) {
  const [offset, setOffset] = useState(0)

  // Cada 450–650 ms bascula una funda. Variar el ritmo lo hace humano.
  useEffect(() => {
    if (!flipping || found) return
    let id = 0
    const schedule = () => {
      id = window.setTimeout(() => {
        setOffset((o) => o + 1)
        schedule()
      }, 450 + Math.random() * 200)
    }
    schedule()
    return () => window.clearTimeout(id)
  }, [flipping, found])

  const shown = found ? offset + 1 : offset
  const fade = {
    initial: false as const,
    animate: leaving ? { opacity: 0, y: '5%' } : { opacity: 1, y: '0%' },
    transition: { duration: 0.35, delay: leaving ? 0.4 : 0, ease: EASE },
  }

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 [perspective:2400px] [perspective-origin:50%_-40%]"
        {...fade}
      >
        {/* Apoyo sobre la mesa: un contacto corto y oscuro bajo la base y una
            sombra amplia hacia abajo a la derecha (la lámpara está arriba a
            la izquierda) */}
        <div className="absolute left-[-2%] right-[-10%] top-[100%] h-[30%] bg-[radial-gradient(ellipse_60%_45%_at_58%_30%,rgb(8_5_3/0.55),transparent_75%)]" />
        <div className="absolute left-[-7%] right-[-7%] top-[109%] h-[5%] rounded-[50%] bg-[rgb(6_4_2/0.85)] blur-[5px]" />
        <CrateBack />
        {Array.from({ length: COUNT }, (_, i) => {
          const rank = mod(i - shown, COUNT)
          if (rank >= COUNT - LEANED) return null
          if (found && rank === 0) return null
          return <CrateSleeve key={i} design={i} rank={rank} />
        })}
      </motion.div>

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 [perspective:2400px] [perspective-origin:50%_-40%]"
        {...fade}
      >
        {Array.from({ length: COUNT }, (_, i) => {
          const rank = mod(i - shown, COUNT)
          if (rank < COUNT - LEANED) return null
          return <CrateSleeve key={i} design={i} rank={rank} />
        })}
        <CrateFront />
      </motion.div>
    </>
  )
}

function mod(n: number, m: number) {
  return ((n % m) + m) % m
}

// ---------- La caja ----------

// Unidades del SVG = % del ancho de la funda. La caja sobresale un poco a
// los costados y hacia atrás: viewBox 116 × 128, corrido (-8, -16).
const BOX = 'absolute left-[-8%] top-[-16%] h-[128%] w-[116%]'

function CrateBack() {
  return (
    <svg viewBox="0 0 116 128" className={BOX} preserveAspectRatio="none">
      <defs>
        <linearGradient id="crate-back" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1a110c" />
          <stop offset="1" stopColor="#2a1a12" />
        </linearGradient>
        {/* Las paredes: la izquierda da la espalda a la lámpara */}
        <linearGradient id="crate-left" x1="0" x2="1">
          <stop offset="0" stopColor="#2b1b13" />
          <stop offset="1" stopColor="#1c120d" />
        </linearGradient>
        <linearGradient id="crate-right" x1="0" x2="1">
          <stop offset="0" stopColor="#4a3021" />
          <stop offset="1" stopColor="#6a4630" />
        </linearGradient>
      </defs>
      {/* El fondo de la caja */}
      <rect x="7" y="0" width="102" height="96" fill="url(#crate-back)" />
      <path d="M7 0.6H109" stroke="#7a5236" strokeOpacity="0.5" strokeWidth="0.6" />
      {/* Los laterales, que se abren hacia adelante */}
      <path d="M0 84 L7 0 L7 96 L0 128 Z" fill="url(#crate-left)" />
      <path d="M116 84 L109 0 L109 96 L116 128 Z" fill="url(#crate-right)" />
      {/* El canto superior de los laterales, gastado */}
      <path d="M0 84 L7 0" stroke="#8a5d3d" strokeOpacity="0.55" strokeWidth="0.7" />
      <path d="M116 84 L109 0" stroke="#b07c52" strokeOpacity="0.7" strokeWidth="0.7" />
    </svg>
  )
}

function CrateFront() {
  return (
    <svg
      viewBox="0 0 116 128"
      className={`${BOX} drop-shadow-[0_18px_22px_rgb(0_0_0/0.55)]`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="crate-front" x1="0" x2="1">
          <stop offset="0" stopColor="#5a3a27" />
          <stop offset="0.45" stopColor="#6d4730" />
          <stop offset="1" stopColor="#4a2f20" />
        </linearGradient>
        <linearGradient id="crate-shade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* El frente: dos tablas, el canto de arriba más claro */}
      <rect x="0" y="84" width="116" height="44" fill="url(#crate-front)" />
      <path d="M0 106H116" stroke="#2a1a11" strokeOpacity="0.6" strokeWidth="0.5" />
      <g stroke="#2a1a11" strokeOpacity="0.28" strokeWidth="0.25" fill="none">
        <path d="M0 90 C30 89 60 92 116 90" />
        <path d="M0 96 C40 98 70 94 116 97" />
        <path d="M0 112 C35 110 80 114 116 111" />
        <path d="M0 120 C30 122 75 118 116 121" />
      </g>
      <rect x="0" y="84" width="116" height="44" fill="url(#crate-shade)" />
      <path d="M0 84.4H116" stroke="#c08a5c" strokeOpacity="0.75" strokeWidth="0.8" />
      {/* La manija calada */}
      <rect x="46" y="92" width="24" height="5.5" rx="2.75" fill="#120b08" />
      <path d="M48.5 92.4H67.5" stroke="#000" strokeOpacity="0.5" strokeWidth="0.6" />
    </svg>
  )
}

// ---------- Las fundas de la batea ----------

// rank 0 = la de adelante parada; 1..4 = más al fondo;
// COUNT-1 = recién hojeada; COUNT-2 = hojeada antes.
function placement(rank: number) {
  if (rank === COUNT - 1) return { rotateX: -54, y: '0%', scale: 1, zIndex: 60 }
  if (rank === COUNT - 2) return { rotateX: -62, y: '1.5%', scale: 1, zIndex: 61 }
  return {
    rotateX: 7,
    y: `${-rank * CRATE_STEP}%`,
    scale: 1 - rank * 0.012,
    zIndex: 50 - rank,
  }
}

// La que vuelve al fondo aparece sin viajar (no puede cruzar a las demás).
function CrateSleeve({ design, rank }: { design: number; rank: number }) {
  const place = placement(rank)
  const toBack = rank === COUNT - LEANED - 1
  return (
    <motion.div
      className="absolute inset-0 origin-bottom"
      style={{ zIndex: place.zIndex }}
      initial={false}
      animate={{
        rotateX: place.rotateX,
        y: place.y,
        scale: place.scale,
        opacity: toBack ? [0, 1] : 1,
      }}
      transition={
        toBack
          ? { duration: 0, opacity: { duration: 0.2 } }
          : { duration: 0.34, ease: [0.3, 0.7, 0.4, 1] }
      }
    >
      <SleeveArt design={design} />
    </motion.div>
  )
}

function SleeveArt({ design }: { design: number }) {
  const art = ART[design % ART.length]
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgb(0_0_0/0.5),0_10px_20px_-8px_rgb(0_0_0/0.6)]"
      style={{ backgroundColor: art.bg, rotate: `${art.tilt}deg` }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        {art.draw}
      </svg>
      {/* Cartón: cantos gastados más claros y la luz que viene de arriba */}
      <div className="absolute inset-0 rounded-[2px] shadow-[inset_0_0_0_1px_rgb(255_240_220/0.16),inset_0_0_6px_rgb(255_240_220/0.12),inset_0_10px_24px_rgb(255_240_220/0.08),inset_0_-30px_40px_rgb(0_0_0/0.28)]" />
    </div>
  )
}

// Semilla fija: la trama de puntos sale siempre igual.
const HALFTONE = Array.from({ length: 11 * 11 }, (_, i) => {
  const cx = (i % 11) * 9.5 + 3
  const cy = Math.floor(i / 11) * 9.5 + 3
  const r = 0.6 + 3.4 * Math.max(0, 1 - Math.hypot(cx - 70, cy - 30) / 78)
  return { cx, cy, r }
})

const ART: { bg: string; tilt: number; draw: ReactNode }[] = [
  // Tipografía de imprenta
  {
    bg: '#C9A54A',
    tilt: -0.6,
    draw: (
      <g fill="#2B2420">
        <text x="8" y="62" fontFamily="Newsreader, Georgia, serif" fontSize="44" letterSpacing="-2">
          33⅓
        </text>
        <rect x="8" y="72" width="84" height="0.8" />
        <rect x="8" y="76" width="52" height="0.8" />
        <text x="8" y="90" fontFamily="IBM Plex Mono, monospace" fontSize="5" letterSpacing="0.6">
          R.P.M. · ESTÉREO
        </text>
      </g>
    ),
  },
  // Trama de puntos (semitono) con una franja de color
  {
    bg: '#3E4B4F',
    tilt: 0.5,
    draw: (
      <>
        <g fill="#E4D6B4">
          {HALFTONE.map((d, i) => (
            <circle key={i} cx={d.cx} cy={d.cy} r={d.r} />
          ))}
        </g>
        <rect x="0" y="78" width="100" height="9" fill="#B5432C" />
      </>
    ),
  },
  // Grabado de olas
  {
    bg: '#23303F',
    tilt: -0.3,
    draw: (
      <g fill="none" stroke="#E4D6B4" strokeWidth="1.6" strokeLinecap="round">
        {[30, 40, 50, 60, 70, 80].map((y, i) => (
          <path
            key={y}
            d={`M-5 ${y} C10 ${y - 8 - i} 22 ${y + 6} 36 ${y - 2} S62 ${y - 10 + i} 76 ${y} S96 ${y - 6} 108 ${y - 1}`}
          />
        ))}
        <path d="M70 14a8 8 0 1 0 0.1 0" strokeWidth="1" />
      </g>
    ),
  },
  // Collage de papel rasgado
  {
    bg: '#E1CFA8',
    tilt: 0.8,
    draw: (
      <>
        <path d="M-2 58 L18 40 L34 46 L52 22 L66 30 L80 12 L104 18 L104 60 L70 64 L40 72 L-2 70Z" fill="#9B3D2A" />
        <path d="M10 100 L14 62 L46 56 L58 66 L88 60 L92 100Z" fill="#C98E3B" />
        <path d="M60 104 L66 74 L104 70 L104 104Z" fill="#2B2420" />
        <path d="M6 30 L44 34" stroke="#2B2420" strokeWidth="0.7" />
        <path d="M22 10 L30 26 L14 24Z" fill="#2B2420" fillOpacity="0.85" />
      </>
    ),
  },
  // Ficha de imprenta: número de serie y lado
  {
    bg: '#EDE3CC',
    tilt: -0.8,
    draw: (
      <g>
        <rect x="6" y="6" width="88" height="88" fill="none" stroke="#2B2420" strokeWidth="0.5" />
        <text x="12" y="58" fontFamily="Newsreader, Georgia, serif" fontSize="30" fill="#2B2420">
          N.º 12
        </text>
        <text x="12" y="84" fontFamily="IBM Plex Mono, monospace" fontSize="5" fill="#2B2420" letterSpacing="1">
          LADO B · 45
        </text>
        <rect x="74" y="74" width="14" height="14" fill="#B5432C" />
      </g>
    ),
  },
  // Lámina botánica a pluma
  {
    bg: '#6E7752',
    tilt: 0.3,
    draw: (
      <g fill="none" stroke="#EDE3CC" strokeWidth="1.1" strokeLinecap="round">
        <path d="M30 96 C34 70 42 46 62 14" />
        {[
          [36, 74, -1],
          [40, 60, 1],
          [46, 46, -1],
          [52, 34, 1],
          [58, 22, -1],
        ].map(([x, y, s], i) => (
          <path
            key={i}
            d={`M${x} ${y} q${s * 14} -4 ${s * 22} -16 q${-s * 14} 2 ${-s * 22} 16`}
            fill="#EDE3CC"
            fillOpacity="0.18"
          />
        ))}
      </g>
    ),
  },
  // Una "foto" de atardecer
  {
    bg: '#5A2E3A',
    tilt: -0.4,
    draw: (
      <>
        <defs>
          <linearGradient id="dusk" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#3A2440" />
            <stop offset="0.55" stopColor="#C8693F" />
            <stop offset="0.62" stopColor="#E3A35A" />
          </linearGradient>
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="2" />
            <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.35 0" />
          </filter>
        </defs>
        <rect width="100" height="100" fill="url(#dusk)" />
        <path d="M0 64 L18 58 L30 61 L46 54 L62 60 L80 55 L100 59 L100 100 L0 100Z" fill="#1E1418" />
        <rect width="100" height="100" filter="url(#grain)" />
        <rect x="0" y="0" width="100" height="10" fill="#EDE3CC" />
      </>
    ),
  },
]
