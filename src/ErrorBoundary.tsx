import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Logo } from './components/Logo'
import { Button } from './components/ui/button'

// Red de seguridad global: si algo revienta al renderizar (un bug, o un
// chunk de pantalla que no baja porque hubo un deploy nuevo y el hash
// viejo ya no existe), en vez de una pantalla en blanco mostramos una hoja
// con la explicación y un botón para recargar. Recargar resuelve el caso
// del chunk viejo y, en general, deja la app en un estado limpio.
// Tiene que ser una clase: React todavía no tiene un hook para esto.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // Queda en la consola para poder diagnosticarlo; no mandamos nada afuera.
    console.error('Error sin atrapar en la app:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <Broken />
  }
}

// La hoja de "algo se rompió": impresa sobre el mostrador, como
// ConnectSpotify, con el mismo fondo de sala que la pantalla de carga.
function Broken() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-sombra px-5">
      <Logo size={20} />
      <section
        role="alert"
        className="paper flex max-w-lg flex-col items-start gap-4 rounded-[2px] px-6 py-8 shadow-[0_1px_2px_rgb(0_0_0/0.35),18px_28px_48px_-18px_rgb(0_0_0/0.7)] sm:px-10 sm:py-10"
      >
        <h1 className="text-[30px] leading-tight sm:text-[40px]">Algo se rompió</h1>
        <p className="text-[17px] leading-[1.55]">
          La página tuvo un problema y no pudo seguir. Recargala y debería
          volver a andar; tu cuenta y tus Gustos están a salvo.
        </p>
        <Button size="lg" onClick={() => window.location.reload()} className="mt-2">
          Recargar
        </Button>
      </section>
    </div>
  )
}
