import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeftRight, ChevronDown, Heart, LogOut, Unplug } from 'lucide-react'
import type { SpotifyUser } from '../types'
import { switchAccount } from '../lib'
import { nextIndex } from '../lib/a11y'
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
  // Al abrir, qué item recibe el foco: el primero (click, Enter, flecha abajo)
  // o el último (flecha arriba), como pide el patrón "menu button" de ARIA.
  const [focusOnOpen, setFocusOnOpen] = useState<'first' | 'last'>('first')
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Los items del menú, en orden, leídos del DOM. Se buscan por role para no
  // tener que guardar una ref por cada uno (algunos aparecen según el caso).
  function items() {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    )
  }

  function openMenu(where: 'first' | 'last') {
    setFocusOnOpen(where)
    setOpen(true)
  }

  // Cierra y, si se pide, devuelve el foco al botón (con Escape, para que el
  // teclado no quede perdido). Con click afuera no: el foco va a donde se hizo
  // click.
  function closeMenu(returnFocus: boolean) {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  // Al abrirse, el foco entra al menú. Va en un efecto porque mientras estaba
  // cerrado el menú es `inert` y no se puede enfocar: hay que esperar al render.
  useEffect(() => {
    if (!open) return
    const list = items()
    const target = focusOnOpen === 'first' ? list[0] : list[list.length - 1]
    target?.focus()
  }, [open, focusOnOpen])

  // Se cierra al hacer click afuera.
  useEffect(() => {
    if (!open) return
    function onPointer(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  // Teclado en el botón: flecha abajo/arriba también abren el menú.
  function onButtonKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openMenu(e.key === 'ArrowDown' ? 'first' : 'last')
    }
  }

  // Teclado dentro del menú: flechas, Home/End, Escape y Tab.
  function onMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeMenu(true)
      return
    }
    // Tab saca el foco del menú: lo cerramos y dejamos que el navegador siga.
    if (e.key === 'Tab') {
      setOpen(false)
      return
    }
    const list = items()
    const current = list.indexOf(document.activeElement as HTMLElement)
    const next = nextIndex(e.key, current, list.length)
    if (next === null) return
    e.preventDefault()
    list[next].focus()
  }

  const avatar = spotifyUser?.images[0]?.url

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        id="account-menu-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Cuenta: ${email}`}
        onClick={() => (open ? closeMenu(false) : openMenu('first'))}
        onKeyDown={onButtonKeyDown}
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

      {/* Cerrado sigue en el DOM para poder animar la salida, pero `inert`:
          ni Tab ni el lector de pantalla llegan a sus items. */}
      <div
        ref={menuRef}
        id="account-menu"
        role="menu"
        aria-labelledby="account-menu-button"
        inert={!open}
        onKeyDown={onMenuKeyDown}
        className={cn(
          'absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-border bg-surface p-1 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)] transition-[opacity,transform] duration-150 ease-out-liner motion-reduce:transition-none',
          open
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-1 opacity-0',
        )}
      >
        <div role="presentation" className="px-3 pb-2 pt-3">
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
        <div role="separator" className="my-1 h-px bg-border" />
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
            <MenuItem
              onClick={() => {
                setOpen(false)
                switchAccount()
              }}
              icon={ArrowLeftRight}
            >
              Cambiar de cuenta de Spotify
            </MenuItem>
            <MenuItem
              onClick={() => {
                setOpen(false)
                onDisconnectSpotify()
              }}
              icon={Unplug}
            >
              Desconectar Spotify
            </MenuItem>
            <div role="separator" className="my-1 h-px bg-border" />
          </>
        )}
        <MenuItem
          onClick={() => {
            setOpen(false)
            onSignOut()
          }}
          icon={LogOut}
        >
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
      // tabIndex -1: los items no están en el orden de Tab; se llega con las
      // flechas (el menú maneja el foco).
      tabIndex={-1}
      onClick={onClick}
      className="flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-foreground transition-colors duration-150 hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-none"
    >
      <Icon className="size-4 text-muted" strokeWidth={1.5} />
      {children}
    </button>
  )
}
