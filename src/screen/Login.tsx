import { useState, type FormEvent } from 'react'
import { ArrowLeft, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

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
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-6 p-6">
          <div>
            <h1 className="text-2xl font-bold">Entrar a Liner</h1>
            <p className="mt-1 text-sm text-subdued">
              Te mandamos un link a tu email. Si es tu primera vez, con eso ya
              creás tu cuenta.
            </p>
          </div>

          {status === 'sent' ? (
            <p role="status" className="text-sm">
              Listo: revisá <strong>{email}</strong> y tocá el link para entrar.
              Puede tardar un minuto; mirá también en spam.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <label htmlFor="email" className="text-sm font-semibold">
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
                className="h-11 rounded-md border border-input bg-base px-3 text-[16px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" size="pill" disabled={status === 'sending'}>
                <Mail />
                {status === 'sending' ? 'Enviando…' : 'Mandame el link'}
              </Button>
            </form>
          )}

          <Button variant="ghost" size="pill" onClick={onBack}>
            <ArrowLeft />
            Volver
          </Button>
        </CardContent>
      </Card>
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
