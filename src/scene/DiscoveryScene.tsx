import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { Crate } from './Crate'
import { Insert } from './Insert'
import { RecordSleeve } from './RecordSleeve'
import { Vinyl } from './Vinyl'
import type { Net } from './phase'
import { useMediaQuery } from './useMediaQuery'
import { useScenePhase } from './useScenePhase'

// La escena del Descubrimiento: alguien hojea la batea por vos, saca una
// funda, la endereza hacia vos y de adentro salen el disco y la hoja.
//
// No sabe de fechas ni de fetch: recibe el estado de red y lo que va
// impreso. Así sirve igual para una edición diaria o semanal.
//
// El estado final se ve igual con o sin animación: la coreografía solo
// decide cómo se llega.

export interface SceneSleeve {
  coverUrl: string
  title: string
  artist: string
  alt: string
}

interface DiscoverySceneProps {
  net: Net
  // Movimiento reducido o pausado: batea quieta y directo al final.
  still: boolean
  sleeve: SceneSleeve | null
  // Lo impreso en la hoja (título, gancho, acción y notas).
  insert: ReactNode
  // El dorso de la funda, debajo de la tapa (la lista de canciones).
  back?: ReactNode
  // Lo que se ve a la derecha mientras se busca o si falla.
  waiting: ReactNode
  failure: ReactNode
  // Lo que anuncia el lector de pantalla (un solo aria-live).
  announce: string
}

const EASE = [0.22, 1, 0.36, 1] as const

export function DiscoveryScene({
  net,
  still,
  sleeve,
  insert,
  back,
  waiting,
  failure,
  announce,
}: DiscoverySceneProps) {
  const { phase, crateShown } = useScenePhase(net, still)
  const wide = useMediaQuery('(min-width: 1024px)')

  // El ancho de la funda, para que la hoja salga desde atrás de ella.
  const slotRef = useRef<HTMLDivElement>(null)
  const [slot, setSlot] = useState(0)
  useEffect(() => {
    const el = slotRef.current
    if (!el) return
    const observer = new ResizeObserver(() => setSlot(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // La tapa empieza a bajar apenas se conoce, antes de que la funda salga.
  const coverUrl = sleeve?.coverUrl
  useEffect(() => {
    if (coverUrl) new Image().src = coverUrl
  }, [coverUrl])

  const settled = phase === 'reposo'
  const opening = phase === 'apertura'
  // Si la hoja salió con animación, al asentarse se despliega el resto.
  // Con el disco ya listo (caché) no hay recorte que abrir.
  const unfoldRef = useRef(false)
  if (opening) unfoldRef.current = true
  const unfolded = unfoldRef.current
  const showSleeve =
    sleeve !== null &&
    (phase === 'encontrado' || phase === 'extraccion' || opening || settled)
  const showInsert = sleeve !== null && (opening || settled)
  const crateOn = crateShown && !settled
  const fromCrate = crateShown

  return (
    <div
      className="grid grid-cols-1 items-start gap-x-14 [--insert-top:calc(var(--sleeve)*0.5)] [--sleeve:min(68vw,340px)] lg:grid-cols-[var(--sleeve)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:[--sleeve:clamp(360px,32vw,440px)]"
    >
      {/* Un solo anuncio para el lector de pantalla */}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* ---- La funda (y la batea mientras se busca) ---- */}
      <div
        ref={slotRef}
        className="relative aspect-square w-[var(--sleeve)] lg:col-start-1 lg:row-start-1"
      >
        {/* El disco: detrás de la funda, sale en la apertura y gira en reposo */}
        {showInsert && (
          <motion.div
            className="absolute left-[50%] top-[4%] z-[5] w-[92%] lg:left-[54%] lg:top-[-7%] lg:w-[94%]"
            initial={settled ? false : { x: '-48%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: EASE, opacity: { duration: 0.15 } }}
          >
            <Vinyl spinning={settled && !still} />
          </motion.div>
        )}

        <Crate
          present={crateOn}
          flipping={!still && net === 'pending'}
          found={phase !== 'espera' && phase !== 'buscando' && phase !== 'error'}
          leaving={phase === 'extraccion' || opening}
        >
          {showSleeve && sleeve && (
            <div className="absolute inset-0 z-10 [perspective:2400px] [perspective-origin:50%_-40%]">
              {/* La sombra queda en la mesa: al levantarse la funda se
                  separa y se suaviza */}
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 rounded-[2px] shadow-[0_2px_3px_rgb(0_0_0/0.45),16px_26px_44px_-14px_rgb(0_0_0/0.75)]"
                initial={false}
                animate={
                  phase === 'extraccion'
                    ? { opacity: 0.35, scale: 0.94 }
                    : { opacity: 1, scale: 1 }
                }
                transition={{ duration: 0.4, ease: EASE }}
              />
              {/* Traslado y giro van en envoltorios distintos */}
              <motion.div
                className="absolute inset-0"
                initial={
                  settled
                    ? false
                    : fromCrate
                      ? { y: '-3.4%' }
                      : { y: 12, opacity: 0 }
                }
                animate={{
                  y: phase === 'extraccion' ? '-34%' : '0%',
                  opacity: 1,
                }}
                transition={{
                  duration: phase === 'encontrado' ? 0.16 : 0.44,
                  ease: EASE,
                }}
              >
                <motion.div
                  className="absolute inset-0 origin-bottom"
                  initial={settled || !fromCrate ? false : { rotateX: 7 }}
                  animate={{ rotateX: phase === 'encontrado' ? 7 : 0 }}
                  transition={{ duration: 0.44, ease: EASE }}
                >
                  <RecordSleeve {...sleeve} className="h-full w-full" />
                </motion.div>
              </motion.div>
            </div>
          )}
        </Crate>
      </div>

      {/* ---- Lo de la derecha: la espera, el error o la hoja ---- */}
      <div className="relative z-10 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {!showInsert && (
          <motion.div
            className="pt-10 lg:pt-[var(--insert-top)]"
            initial={false}
            animate={{ opacity: phase === 'extraccion' ? 0 : 1 }}
            transition={{ duration: 0.2 }}
          >
            {phase === 'error' ? failure : waiting}
          </motion.div>
        )}

        {showInsert && (
          // La máscara local: la hoja arranca oculta detrás de la funda y se
          // recorta en el borde de la tapa. Al asentarse se saca el recorte,
          // así entra una nota de cualquier largo.
          <div
            className={cn(
              'pt-6 lg:-ml-14 lg:pl-14 lg:pt-[var(--insert-top)]',
              // Durante la apertura, recortada al alto de la funda. Al
              // asentarse el recorte se abre (rápido) hasta dejar de cortar
              // nada: lo que estaba debajo de la funda se despliega.
              !settled &&
                (wide
                  ? '[clip-path:inset(-40px_-80px_calc(100%-var(--sleeve))_0)]'
                  : '[clip-path:inset(0_-40px_calc(100%-var(--sleeve))_-40px)]'),
              settled &&
                unfolded &&
                (wide
                  ? '[clip-path:inset(-40px_-80px_-120px_-80px)] transition-[clip-path] duration-500 ease-out-liner'
                  : '[clip-path:inset(-40px_-40px_-120px_-40px)] transition-[clip-path] duration-500 ease-out-liner'),
            )}
          >
            <motion.div
              initial={
                settled
                  ? false
                  : wide
                    ? { x: '-100%' }
                    : { y: -Math.max(slot * 0.9, 200) }
              }
              animate={{ x: 0, y: 0 }}
              transition={{
                duration: crateShown ? 0.5 : 0.42,
                ease: EASE,
              }}
            >
              <Insert>{insert}</Insert>
            </motion.div>
          </div>
        )}
      </div>

      {/* ---- El dorso de la funda ---- */}
      {back && settled && (
        <div className="order-last mt-10 w-full lg:order-none lg:col-start-1 lg:row-start-2 lg:w-[var(--sleeve)]">
          {back}
        </div>
      )}
    </div>
  )
}
