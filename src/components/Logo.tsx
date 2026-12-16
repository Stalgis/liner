import { cn } from '@/lib/utils'

// El logo de Liner: la etiqueta central de un vinilo (un círculo rojo tinta
// con su agujero) + el nombre en Newsreader.
//
// `size` es el tamaño de la letra en px; la marca y el espacio se escalan
// a partir de él para que el logo se vea igual en el header y en grande.
//
// Alineación: el texto se recorta a la altura de las mayúsculas
// (text-box: trim-both cap alphabetic). Sin eso, la caja del texto incluye
// el espacio de los descendentes (que "Liner" no tiene) y el círculo queda
// más bajo que las letras.
interface LogoProps {
  size?: number
  className?: string
}

export function Logo({ size = 20, className }: LogoProps) {
  const mark = Math.round(size * 0.85)

  return (
    <span
      className={cn('inline-flex items-center text-foreground', className)}
      style={{ gap: Math.round(size * 0.35) }}
    >
      <LogoMark size={mark} />
      <span
        className="trim-cap font-serif font-medium"
        style={{
          fontSize: size,
          lineHeight: 1,
          letterSpacing: size >= 48 ? '-0.02em' : undefined,
        }}
      >
        Liner
      </span>
    </span>
  )
}

// Solo la marca. El agujero es un hueco real (fill-rule evenodd): se ve el
// fondo que haya detrás, sea claro u oscuro. En tamaños chicos el agujero
// crece para que no desaparezca, y el surco interno aparece recién en grande.
export function LogoMark({ size = 18 }: { size?: number }) {
  const hole = size < 24 ? 9 : 5
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="var(--color-sello)"
        fillRule="evenodd"
        d={`M44 0a44 44 0 1 1 0 88a44 44 0 1 1 0-88Z M44 ${44 - hole}a${hole} ${hole} 0 1 0 0 ${hole * 2}a${hole} ${hole} 0 1 0 0-${hole * 2}Z`}
      />
      {size >= 48 && (
        <circle
          cx="44"
          cy="44"
          r="30"
          fill="none"
          stroke="#F7F5F0"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
      )}
    </svg>
  )
}
