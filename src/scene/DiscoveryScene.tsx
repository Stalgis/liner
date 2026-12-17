import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useAnimate } from 'motion/react'
import { cn } from '@/lib/utils'
import { CRATE_STEP, Crate } from './Crate'
import { Insert } from './Insert'
import { RecordSleeve } from './RecordSleeve'
import { Vinyl } from './Vinyl'
import type { Net } from './phase'
import { useMediaQuery } from './useMediaQuery'
import { useScenePhase } from './useScenePhase'

// La escena del Descubrimiento: alguien hojea la batea por vos, saca una
// funda, la acerca y de adentro salen el disco y la hoja.
//
// No sabe de fechas ni de fetch: recibe el estado de red y lo que va
// impreso. Así sirve igual para una edición diaria o semanal.
//
// El lugar final de cada objeto (la funda a la izquierda, la hoja a la
// derecha; en mobile la funda centrada y la hoja abajo) está reservado desde
// el principio. La batea se dibuja centrada encima, y la funda elegida es UN
// solo elemento que viaja desde la batea hasta su lugar: se mide la distancia
// real entre los dos y se anima con una línea de tiempo (1,8 s) que no se
// corta al cambiar de fase.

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
  // Lo que se ve debajo de la batea mientras se busca, o si falla.
  waiting: ReactNode
  failure: ReactNode
  // Lo que anuncia el lector de pantalla (un solo aria-live).
  announce: string
}

const OUT = [0.22, 1, 0.36, 1] as const
const TRAVEL = [0.45, 0, 0.2, 1] as const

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
  // Si falla, la escena se frena y se retira: primero va el motivo y
  // "Reintentar", que tienen que entrar sin scroll (también a 1366 × 768 y
  // 390 × 844). Al reintentar vuelve la batea.
  const errorCompact = phase === 'error'
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const slotRef = useRef<HTMLDivElement>(null)
  const crateRef = useRef<HTMLDivElement>(null)
  const columnRef = useRef<HTMLDivElement>(null)
  // La columna se ancla solo si entra entera (con margen) en la pantalla.
  const [pinnable, setPinnable] = useState(false)
  useEffect(() => {
    const el = columnRef.current
    if (!el) return
    const check = () =>
      setPinnable(el.offsetHeight > 0 && el.offsetHeight + 48 <= window.innerHeight)
    const observer = new ResizeObserver(check)
    observer.observe(el)
    window.addEventListener('resize', check)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', check)
    }
  }, [])
  const running = useRef<ReturnType<typeof animate> | null>(null)

  // La tapa empieza a bajar apenas se conoce, antes de que la funda salga.
  const coverUrl = sleeve?.coverUrl
  useEffect(() => {
    if (coverUrl) new Image().src = coverUrl
  }, [coverUrl])

  const settled = phase === 'reposo'
  const searching = phase === 'espera' || phase === 'buscando'
  const objects =
    sleeve !== null && !searching && phase !== 'error'
  const crateOn = crateShown && !settled
  // Si la hoja salió con animación, al asentarse se despliega el resto.
  const unfoldRef = useRef(false)
  if (phase === 'apertura') unfoldRef.current = true
  const unfolded = unfoldRef.current

  // ---- La línea de tiempo ----
  // Arranca al encontrar el disco (con batea) o al abrir directo (respuesta
  // instantánea). Antes de pintar deja cada objeto en su punto de partida,
  // así no hay un cuadro con todo en su lugar final.
  useLayoutEffect(() => {
    const viaCrate = phase === 'encontrado'
    const quick = phase === 'apertura' && !crateShown
    if (!viaCrate && !quick) return
    const root = scope.current
    const slot = slotRef.current
    if (!root || !slot) return
    const q = (name: string) =>
      root.querySelector<HTMLElement>(`[data-s="${name}"]`)
    const move = q('move')
    const tilt = q('tilt')
    const shadow = q('shadow')
    const vinyl = q('vinyl')
    const sheet = q('insert')
    if (!move || !tilt || !shadow || !vinyl || !sheet) return

    const size = slot.offsetWidth
    // La hoja arranca entera detrás de la funda: corrida su ancho más el
    // espacio entre las columnas (en mobile, hacia arriba).
    const hidden = wide
      ? -(sheet.offsetWidth + size * 0.3)
      : -Math.max(size * 0.9, 200)
    const sheetFrom = wide ? { x: [hidden, 0] } : { y: [hidden, 0] }
    vinyl.style.opacity = '0'
    sheet.style.transform = wide
      ? `translateX(${hidden}px)`
      : `translateY(${hidden}px)`

    if (quick) {
      move.style.opacity = '0'
      running.current = animate([
        [move, { opacity: [0, 1], y: [12, 0] }, { duration: 0.3, ease: OUT }],
        [vinyl, { opacity: [0, 1], x: ['-48%', '0%'] }, { duration: 0.5, at: 0.1, ease: OUT }],
        [sheet, sheetFrom, { duration: 0.5, at: 0.15, ease: OUT }],
      ])
      return
    }

    // Desde la batea: dónde está su funda de adelante respecto del lugar
    // final, medido en la página tal como está ahora.
    const crate = crateRef.current
    const from = crate?.getBoundingClientRect()
    const to = slot.getBoundingClientRect()
    const dx = from ? from.left - to.left : 0
    const dy = from ? from.top - to.top : 0
    const step = (size * CRATE_STEP) / 100
    const lift = size * 0.38

    move.style.transform = `translateX(${dx}px) translateY(${dy - step}px)`
    tilt.style.transform = 'rotateX(7deg)'

    running.current = animate([
      // 0–250 ms: frenan las vecinas; la elegida pasa adelante
      [move, { x: [dx, dx], y: [dy - step, dy] }, { duration: 0.25, at: 0, ease: OUT }],
      // 250–500 ms: pausa para reconocer la tapa
      // 500–850 ms: sube y libera el borde; la sombra se separa
      [move, { y: dy - lift }, { duration: 0.35, at: 0.5, ease: OUT }],
      [shadow, { opacity: 0.35, scale: 0.93, y: '6%' }, { duration: 0.35, at: 0.5, ease: OUT }],
      // 850–1350 ms: se endereza y viaja hasta su lugar
      [tilt, { rotateX: [7, 0] }, { duration: 0.45, at: 0.85, ease: OUT }],
      [move, { x: 0, y: 0 }, { duration: 0.5, at: 0.85, ease: TRAVEL }],
      // 1150–1350 ms: al apoyarse, la sombra vuelve al contacto
      [shadow, { opacity: 1, scale: 1, y: '0%' }, { duration: 0.25, at: 1.15, ease: OUT }],
      // 1050–1650 ms: el disco sale de adentro de la funda
      [vinyl, { opacity: [0, 1], x: ['-48%', '0%'] }, { duration: 0.6, at: 1.05, ease: OUT }],
      // 1150–1800 ms: la hoja sale desde atrás de la tapa
      [sheet, sheetFrom, { duration: 0.65, at: 1.15, ease: OUT }],
    ])
    // Sin limpieza acá: el cambio de fase no corta el movimiento. Se corta
    // solo al desmontar (abajo) o al resolver de golpe por la pausa.
    // Solo al entrar a estas fases: el resto de los cambios no reinicia nada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  useEffect(() => () => running.current?.stop(), [])

  // Si se pausa o se reduce el movimiento a mitad de camino, se resuelve al
  // final de inmediato.
  useEffect(() => {
    if (settled && running.current) {
      running.current.complete()
      running.current = null
    }
  }, [settled])

  return (
    <div
      ref={scope}
      className={cn(
        // La funda (y la batea) se achican si la pantalla es baja, para que
        // la batea, "Buscando tu disco…" y la pausa entren a la vista.
        'relative isolate grid grid-cols-1 [--lift:calc(var(--sleeve)*0.3)] [--sleeve:min(78vw,360px,calc((100svh-250px)/1.55))] lg:grid-cols-[var(--sleeve)_minmax(0,1fr)] lg:gap-x-[calc(var(--sleeve)*0.3)] lg:[--sleeve:min(clamp(380px,32vw,460px),calc((100svh-230px)/1.5))]',
        !settled && !errorCompact && 'min-h-[calc(var(--lift)+var(--sleeve)*1.2+8rem)]',
      )}
    >
      {/* Un solo anuncio para el lector de pantalla */}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* ---- La batea, centrada, con lugar arriba para levantar la funda ---- */}
      {crateOn && !errorCompact && (
        <div
          ref={crateRef}
          className="absolute left-[calc(50%-var(--sleeve)/2)] top-[var(--lift)] aspect-square w-[var(--sleeve)]"
        >
          <Crate
            flipping={!still && net === 'pending'}
            found={!searching}
            leaving={phase === 'extraccion' || phase === 'apertura'}
          />
        </div>
      )}

      {/* ---- Debajo de la batea: la espera o el error ---- */}
      {(searching || phase === 'error' || (crateOn && phase === 'encontrado')) && (
        <motion.div
          className={cn(
            'inset-x-0 z-40 flex justify-center px-2 text-center',
            errorCompact
              ? 'relative col-span-full pb-8'
              : 'absolute top-[calc(var(--lift)+var(--sleeve)*1.12)]',
          )}
          initial={false}
          animate={{ opacity: phase === 'encontrado' ? 0 : 1 }}
          transition={{ duration: 0.2 }}
        >
          {phase === 'error' ? failure : waiting}
        </motion.div>
      )}

      {/* ---- La columna de la funda: la tapa con su disco y, debajo, el
          dorso. En escritorio y en reposo acompaña la lectura (sticky) si
          entra entera en la pantalla; si la lista es larga, no se ancla
          para que se pueda llegar a todas las canciones. En mobile la
          columna se disuelve (contents) y el dorso va al final. ---- */}
      <div
        ref={columnRef}
        className={cn(
          'contents lg:col-start-1 lg:row-start-1 lg:block lg:self-start',
          settled && pinnable && 'lg:sticky lg:top-6',
        )}
      >
      <div
        ref={slotRef}
        className={cn(
          'relative mx-auto aspect-square w-[var(--sleeve)] lg:mx-0',
          errorCompact && 'hidden',
        )}
      >
        {objects && sleeve && (
          <>
            {/* El disco: detrás de la funda, asoma un tercio */}
            <div
              data-s="vinyl"
              className="absolute left-[44%] top-[3%] z-[15] w-[92%]"
            >
              <Vinyl spinning={settled && !still} />
            </div>

            {/* La funda: traslado, giro y sombra en planos separados */}
            <div data-s="move" className="absolute inset-0 z-20">
              <div
                data-s="shadow"
                aria-hidden="true"
                className="absolute inset-0 rounded-[2px] shadow-[0_2px_3px_rgb(0_0_0/0.5),14px_24px_40px_-12px_rgb(0_0_0/0.7)]"
              />
              <div className="absolute inset-0 [perspective:2400px] [perspective-origin:50%_-40%]">
                <div data-s="tilt" className="absolute inset-0 origin-bottom">
                  <RecordSleeve {...sleeve} className="h-full w-full" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

        {/* ---- El dorso de la funda ---- */}
        {back && settled && (
          <div className="order-last mx-auto mt-8 w-full max-w-[680px] lg:mx-0 lg:mt-10 lg:w-[var(--sleeve)]">
            {back}
          </div>
        )}
      </div>

      {/* ---- La hoja ---- */}
      <div className="relative z-[18] min-w-0 lg:col-start-2 lg:row-start-1">
        {objects && (
          // La máscara local: la hoja arranca oculta detrás de la funda y se
          // recorta al alto de la tapa. Al asentarse el recorte se abre hasta
          // no cortar nada: lo que estaba debajo de la funda se despliega.
          <div
            className={cn(
              'pt-6 lg:-ml-[calc(var(--sleeve)*0.3)] lg:pl-[calc(var(--sleeve)*0.3)] lg:pt-[calc(var(--sleeve)*0.04)]',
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
            <div data-s="insert" className="max-w-[680px]">
              <Insert>{insert}</Insert>
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
