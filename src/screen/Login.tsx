import { useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/Logo'

interface LoginProps {
  onSendMagicLink: (email: string) => Promise<void>
  onBack: () => void
}

// Entrar a Liner con un magic link: el usuario escribe su email, le llega un
// link y al tocarlo vuelve con la sesión iniciada. No hay contraseñas.
function Login({ onSendMagicLink, onBack }: LoginProps) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setStatus('sending')
    setError(null)
    try {
      await onSendMagicLink(email.trim())
      setStatus('sent')
    } catch (err) {
      setStatus('idle')
      setError(friendlyError(err))
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6 lg:px-8">
        <Logo size={20} />
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-subdued transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" strokeWidth={1.5} />
          Volver
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-24">
        <div className="rise-in w-full max-w-sm">
          <h1 className="text-4xl leading-tight tracking-[-0.01em]">
            Entrar a Liner
          </h1>

          {status === 'sent' ? (
            <div role="status" className="mt-4 flex flex-col gap-3">
              <p className="text-[15px] leading-6">
                Te mandamos un link a{' '}
                <span className="font-medium text-foreground">{email}</span>.
                Tocalo para entrar.
              </p>
              <p className="text-[13px] text-muted">
                Puede tardar un minuto. Si no llega, mirá en spam.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-3 text-[15px] leading-6">
                Te mandamos un link a tu email. Si es tu primera vez, con eso
                ya creás tu cuenta.
              </p>
              <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-2">
                <label
                  htmlFor="email"
                  className="text-[13px] font-medium text-subdued"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vos@ejemplo.com"
                  className="h-11 rounded-lg border border-input bg-surface px-3 text-[15px] text-foreground transition-[border-color,box-shadow] duration-150 placeholder:text-muted hover:border-[rgb(27_26_23/0.28)] focus-visible:border-sello focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sello/20"
                />
                {error && (
                  <p role="alert" className="text-[13px] text-destructive">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  size="lg"
                  disabled={status === 'sending'}
                  className="mt-4"
                >
                  {status === 'sending' ? 'Enviando…' : 'Mandame el link'}
                </Button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

// Supabase limita cuántos links se pueden pedir seguidos (uno por minuto por
// email, y pocos por hora en total con su servidor de email por defecto).
function friendlyError(err: unknown): string {
  const status = (err as { status?: number })?.status
  if (status === 429) {
    return 'Pediste demasiados links seguidos. Esperá un minuto y probá de nuevo.'
  }
  return 'No pudimos mandar el link. Revisá el email y probá de nuevo.'
}

export default Login
