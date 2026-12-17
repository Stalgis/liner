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
      className="relative mx-auto w-full max-w-[620px] [--sleeve:min(66vw,400px)] lg:ml-auto lg:mr-0"
    >
      {/* La funda, apenas girada, con el disco asomando a la derecha */}
      <div className="relative ml-auto mr-[14%] w-[var(--sleeve)] rotate-[1.5deg] lg:mr-[16%]">
        <div className="absolute left-[44%] top-[3%] w-[92%]">
          <Vinyl spinning={!still} />
        </div>
        <div className="relative z-10 shadow-[0_2px_3px_rgb(0_0_0/0.5),14px_24px_40px_-12px_rgb(0_0_0/0.7)]">
          <RecordSleeve
            coverUrl={pick.coverUrl}
            title={pick.album}
            artist={pick.artist}
            alt={`Tapa de ${pick.album}, de ${pick.artist}`}
          />
        </div>
      </div>

      {/* La nota cruza la esquina de abajo de la funda */}
      <div className="relative z-20 -mt-[18%] mr-auto w-[min(100%,400px)] -rotate-[0.6deg] sm:ml-[4%]">
        <Insert>
          <div className="px-6 pb-4 pt-5 sm:px-7">
            <p className="flex items-center gap-2 font-mono text-[11px] text-muted">
              <LogoMark size={11} />
              Ejemplo · {catalogNumber(EXAMPLE_DATE)} · {dayHeading(EXAMPLE_DATE)}
            </p>
            <p className="mt-3 font-serif text-[24px] leading-tight text-text">
              {pick.album}
              <span className="text-subdued"> · {pick.artist}</span>
            </p>
            <p className="mt-2 font-serif text-[18px] leading-[1.5] text-text">
              {pick.hook}
            </p>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={notesId}
              onClick={() => setOpen((o) => !o)}
              className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-md text-[15px] font-medium text-text underline-offset-4 transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                className="border-t border-border px-6 pb-6 pt-5 sm:px-7"
              >
                <h3 className="text-[20px] leading-tight">Por qué vos</h3>
                <p className="mt-2 font-serif text-[17px] leading-[1.55] text-text">
                  {pick.whyYou}
                </p>
                <h3 className="mt-5 text-[20px] leading-tight">Prestá atención a</h3>
                <p className="mt-2 font-serif text-[17px] leading-[1.55] text-text">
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
