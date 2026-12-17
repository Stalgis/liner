import { useId, useState } from 'react'
import { motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { LogoMark } from '@/components/Logo'
import { catalogNumber, dayHeading } from '@/lib/date'
import { Insert } from '@/scene/Insert'
import { RecordSleeve } from '@/scene/RecordSleeve'
import { Vinyl } from '@/scene/Vinyl'
import { useMotionPref } from '@/scene/useMotionPref'
import { EXAMPLE_DATE, EXAMPLE_PICK as pick } from './example'

// La vidriera: un Descubrimiento del día real apoyado en el mostrador. La
// tapa, el disco asomando y la hoja de la nota saliendo de abajo, con una
// frase real. "Leer la nota" despliega la hoja (clic, toque o teclado).
export function Preview() {
  const [open, setOpen] = useState(false)
  const notesId = useId()
  const { still } = useMotionPref()

  return (
    <figure
      aria-label={`Ejemplo de Descubrimiento del día: ${pick.album}, de ${pick.artist}`}
      className="relative mx-auto w-full max-w-[560px] [--sleeve:min(64vw,380px)]"
    >
      <figcaption className="mb-4 font-mono text-xs text-muted">
        Ejemplo · {dayHeading(EXAMPLE_DATE)} · {catalogNumber(EXAMPLE_DATE)}
      </figcaption>

      {/* La funda y el disco que asoma a la derecha */}
      <div className="relative w-[var(--sleeve)]">
        <div className="absolute left-[52%] top-[4%] w-[92%]">
          <Vinyl spinning={!still} />
        </div>
        <div className="relative z-10 shadow-[0_2px_3px_rgb(0_0_0/0.45),16px_26px_44px_-14px_rgb(0_0_0/0.75)]">
          <RecordSleeve
            coverUrl={pick.coverUrl}
            title={pick.album}
            artist={pick.artist}
            alt={`Tapa de ${pick.album}, de ${pick.artist}`}
          />
        </div>
      </div>

      {/* La hoja: sale de abajo de la funda, corrida a la derecha */}
      <div className="relative z-20 -mt-10 ml-[12%] sm:ml-[18%]">
        <Insert>
          <div className="px-6 pb-5 pt-6 sm:px-8 sm:pt-7">
            <p className="font-mono text-xs text-muted">
              {pick.year} · {pick.artist}
            </p>
            <p className="mt-1 font-serif text-[26px] leading-tight text-text">
              {pick.album}
            </p>
            <p className="mt-3 font-serif text-[19px] leading-[1.5] text-text">
              {pick.hook}
            </p>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={notesId}
              onClick={() => setOpen((o) => !o)}
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-md text-[15px] font-medium text-text underline-offset-4 transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {open ? 'Cerrar la nota' : 'Leer la nota'}
              <ChevronDown
                aria-hidden="true"
                className={
                  'size-4 transition-transform duration-150 ' +
                  (open ? 'rotate-180' : '')
                }
              />
            </button>
          </div>

          <div id={notesId} hidden={!open}>
            {open && (
              <motion.div
                initial={still ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="border-t border-border px-6 pb-7 pt-6 sm:px-8"
              >
                <h3 className="text-[20px] leading-tight">Por qué vos</h3>
                <p className="mt-2 font-serif text-[18px] leading-[1.55] text-text">
                  {pick.whyYou}
                </p>
                <div className="mt-6 flex items-center gap-2.5">
                  <LogoMark size={14} />
                  <h3 className="text-[20px] leading-tight">Prestá atención a</h3>
                </div>
                <p className="mt-2 font-serif text-[18px] leading-[1.55] text-text">
                  {pick.listenFor}
                </p>
              </motion.div>
            )}
          </div>
        </Insert>
      </div>
    </figure>
  )
}
