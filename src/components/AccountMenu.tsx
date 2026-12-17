import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, ChevronDown, Heart, LogOut, Unplug } from 'lucide-react'
import type { SpotifyUser } from '../types'
import { switchAccount } from '../lib'
import { cn } from '@/lib/utils'

// La cuenta, en un menú chico del header. Antes era una card arriba del
// Descubrimiento del día; ahora la página es el disco y la cuenta es un ajuste.
//
// Hay dos sesiones (ver ADR 0001): la cuenta de Liner (el email) y, adentro,
// la conexión opcional con Spotify.
interface AccountMenuProps {
  email: string
  spotifyUser: SpotifyUser | null
  // Sin esto (ej. ya está en la pantalla de Gustos) no aparece la opción.
  onEditGustos?: () => void
  onDisconnectSpotify: () => void
  onSignOut: () => void
}

export function AccountMenu({
  email,
  spotifyUser,
  onEditGustos,
  onDisconnectSpotify,
  onSignOut,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Se cierra al hacer click afuera o con Escape.
  useEffect(() => {
    if (!open) return
    function onPointer(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const avatar = spotifyUser?.images[0]?.url

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2 rounded-lg pl-1.5 pr-2 text-sm text-subdued transition-colors duration-150 hover:bg-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {avatar ? (
          <img src={avatar} alt="" className="size-7 rounded-full object-cover" />
        ) : (
          <span className="flex size-7 items-center justify-center rounded-full bg-elevated text-xs font-medium text-subdued">
            {email.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="hidden max-w-48 truncate sm:inline">{email}</span>
        <ChevronDown className="size-4" />
      </button>

      <div
        role="menu"
        className={cn(
          'absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-border bg-surface p-1 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)] transition-[opacity,transform] duration-150 ease-out-liner',
          open
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-1 opacity-0',
        )}
      >
        <div className="px-3 pb-2 pt-3">
          <p className="truncate text-sm text-foreground">{email}</p>
          <p className="mt-1 flex items-center gap-2 text-xs text-muted">
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                spotifyUser ? 'bg-spotify' : 'bg-muted/50',
              )}
            />
            {spotifyUser
              ? `Spotify: ${spotifyUser.display_name}`
              : 'Spotify sin conectar'}
          </p>
        </div>
        <div className="my-1 h-px bg-border" />
        {onEditGustos && (
          <MenuItem
            onClick={() => {
              setOpen(false)
              onEditGustos()
            }}
            icon={Heart}
          >
            Mis Gustos
          </MenuItem>
        )}
        {spotifyUser && (
          <>
            <MenuItem onClick={switchAccount} icon={ArrowLeftRight}>
              Cambiar de cuenta de Spotify
            </MenuItem>
            <MenuItem onClick={onDisconnectSpotify} icon={Unplug}>
              Desconectar Spotify
            </MenuItem>
            <div className="my-1 h-px bg-border" />
          </>
        )}
        <MenuItem onClick={onSignOut} icon={LogOut}>
          Cerrar sesión
        </MenuItem>
      </div>
    </div>
  )
}

function MenuItem({
  onClick,
  icon: Icon,
  children,
}: {
  onClick: () => void
  icon: typeof LogOut
  children: string
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-foreground transition-colors duration-150 hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-none"
    >
      <Icon className="size-4 text-muted" strokeWidth={1.5} />
      {children}
    </button>
  )
}
