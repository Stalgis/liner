import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'

// La batea: una caja de madera con fundas paradas que alguien hojea por vos.
//
// Se arma alrededor del mismo lugar donde termina la funda elegida, así no
// hay cortes: la funda que sale de la batea es la que queda en la mesa.
// Tiene dos planos con la funda elegida (children) en el medio:
//   - atrás: el fondo de la caja y las fundas paradas, cada una un poco más
//     arriba y más chica cuanto más al fondo (miramos apenas desde arriba);
//   - adelante: las fundas ya hojeadas, inclinadas hacia vos, y el frente de
//     la caja, que tapa la parte baja de todo (la oclusión real).
//
// Hojear = la funda de adelante bascula sobre su borde inferior hacia el
// lector y deja ver la siguiente. Las fundas son gráficas propias, sin
// nombres: no parecen botones ni discos reales.

const COUNT = 7
const LEANED = 2 // fundas ya hojeadas, apoyadas hacia adelante

interface CrateProps {
  // La batea está en escena (si no, solo queda la funda elegida).
  present: boolean
  // Se hojea. Si es false queda quieta (error, movimiento reducido o pausado).
  flipping: boolean
  // Se encontró el disco: una última hojeada deja adelante la funda elegida
  // (children), que ocupa el lugar de la de adelante.
  found: boolean
  // La funda elegida ya salió: las demás quedan atrás y se apagan.
  leaving: boolean
  children: ReactNode
}

export function Crate({ present, flipping, found, leaving, children }: CrateProps) {
  const [offset, setOffset] = useState(0)

  // Cada 450–650 ms bascula una funda. Variar el ritmo lo hace humano.
  useEffect(() => {
    if (!present || !flipping || found) return
    let id = 0
    const schedule = () => {
      id = window.setTimeout(() => {
        setOffset((o) => o + 1)
        schedule()
      }, 450 + Math.random() * 200)
    }
    schedule()
    return () => window.clearTimeout(id)
  }, [present, flipping, found])

  // Al encontrar, una hojeada más: la de adelante se inclina y deja ver la
  // elegida.
  const shown = found ? offset + 1 : offset

  return (
    <>
      {present && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 [perspective:2400px] [perspective-origin:50%_-40%]"
          animate={leaving ? { opacity: 0, y: '4%' } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* El fondo de la caja */}
          <div className="wood absolute -inset-x-[7%] bottom-[-6%] top-[-16%] rounded-t-[3px] brightness-[0.5]" />
          <div className="absolute -inset-x-[7%] top-[-16%] h-[6%] bg-gradient-to-b from-black/50 to-transparent" />
          {Array.from({ length: COUNT }, (_, i) => {
            const rank = mod(i - shown, COUNT)
            if (rank >= COUNT - LEANED) return null
            // La de adelante la reemplaza la elegida al encontrar.
            if (found && rank === 0) return null
            return <CrateSleeve key={i} design={i} rank={rank} />
          })}
        </motion.div>
      )}

      {children}

      {present && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 [perspective:2400px] [perspective-origin:50%_-40%]"
          animate={leaving ? { opacity: 0, y: '4%' } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          {Array.from({ length: COUNT }, (_, i) => {
            const rank = mod(i - shown, COUNT)
            if (rank < COUNT - LEANED) return null
            return <CrateSleeve key={i} design={i} rank={rank} />
          })}
          {/* El frente de la caja: tapa el tercio de abajo */}
          <div className="absolute -inset-x-[8%] bottom-[-12%] top-[68%] z-[70] overflow-hidden rounded-b-[3px] shadow-[0_-6px_14px_-6px_rgb(0_0_0/0.6),0_18px_30px_-14px_rgb(0_0_0/0.7)]">
            <div className="wood absolute inset-0 brightness-[0.9]" />
            <div className="absolute inset-x-0 top-0 h-[5px] bg-gradient-to-b from-[#a8744a]/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/40" />
          </div>
        </motion.div>
      )}
    </>
  )
}

function mod(n: number, m: number) {
  return ((n % m) + m) % m
}

// Dónde queda cada funda según su lugar en la batea.
// rank 0 = la de adelante parada; 1..4 = más al fondo;
// COUNT-1 = recién hojeada; COUNT-2 = hojeada antes.
function placement(rank: number) {
  if (rank === COUNT - 1) return { rotateX: -54, y: '0%', scale: 1, zIndex: 60 }
  if (rank === COUNT - 2) return { rotateX: -62, y: '1.5%', scale: 1, zIndex: 61 }
  return {
    rotateX: 7,
    y: `${-rank * 3.4}%`,
    scale: 1 - rank * 0.014,
    zIndex: 50 - rank,
  }
}

// Solo la parte trasera del recorrido anima; la que vuelve al fondo aparece
// sin viajar (no puede cruzar a las demás).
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

// Siete fundas gráficas originales: formas simples en tonos gastados, con
// un leve giro y un canto más claro distinto en cada una.
const ART: { bg: string; tilt: number; draw: ReactNode }[] = [
  {
    bg: '#C08A3E',
    tilt: -0.6,
    draw: <circle cx="62" cy="44" r="26" fill="#2B2420" />,
  },
  {
    bg: '#3F4A4E',
    tilt: 0.5,
    draw: (
      <g fill="#D9C7A2">
        <rect x="0" y="18" width="100" height="6" />
        <rect x="0" y="34" width="100" height="6" />
        <rect x="0" y="50" width="100" height="6" />
      </g>
    ),
  },
  {
    bg: '#7A2E2A',
    tilt: -0.3,
    draw: <path d="M0 100 100 0V40L40 100Z" fill="#D9C7A2" fillOpacity="0.85" />,
  },
  {
    bg: '#D9C7A2',
    tilt: 0.8,
    draw: (
      <g fill="#263243">
        <rect x="14" y="14" width="30" height="30" />
        <rect x="56" y="56" width="30" height="30" />
        <rect x="56" y="14" width="30" height="30" fillOpacity="0.35" />
      </g>
    ),
  },
  {
    bg: '#5E5A36',
    tilt: -0.8,
    draw: <path d="M0 100A50 50 0 0 1 100 100Z" fill="#C08A3E" />,
  },
  {
    bg: '#263243',
    tilt: 0.3,
    draw: (
      <g fill="none" stroke="#C9B79C" strokeWidth="3">
        <circle cx="30" cy="70" r="16" />
        <circle cx="30" cy="70" r="28" />
        <circle cx="30" cy="70" r="40" />
      </g>
    ),
  },
  {
    bg: '#A4552F',
    tilt: -0.4,
    draw: <rect x="0" y="0" width="38" height="100" fill="#2B2420" />,
  },
]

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
      {/* Desgaste: cantos apenas más claros y una luz que viene de arriba */}
      <div className="absolute inset-0 rounded-[2px] shadow-[inset_0_0_0_1px_rgb(255_240_220/0.14),inset_0_10px_24px_rgb(255_240_220/0.08),inset_0_-30px_40px_rgb(0_0_0/0.25)]" />
    </div>
  )
}
