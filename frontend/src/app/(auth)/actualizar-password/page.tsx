'use client'

import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, ShieldAlert, ShieldCheck } from 'lucide-react'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { authService } from '@/services/api/authService'

export default function ActualizarPasswordPage() {
  const router = useRouter()
  const processedRef = useRef(false)

  const [verifying, setVerifying] = useState(true)
  const [sessionReady, setSessionReady] = useState(false)
  const [recoveryToken, setRecoveryToken] = useState<string | undefined>(undefined)
  const [linkError, setLinkError] = useState<string | null>(null)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    if (processedRef.current) return
    processedRef.current = true

    const supabase = createClient()

    const initRecoverySession = async () => {
      try {
        const url = new URL(window.location.href)
        const queryParams = url.searchParams
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''))

        const errorDesc =
          queryParams.get('error_description') || hashParams.get('error_description')
        if (errorDesc) {
          setLinkError(
            'El enlace de recuperación es inválido o ha expirado. Solicita uno nuevo.'
          )
          setVerifying(false)
          return
        }

        const code = queryParams.get('code')
        if (code) {
          const { data, error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code)
          if (exchangeError || !data.session) {
            setLinkError(
              'El código de recuperación expiró o ya fue utilizado. Solicita un nuevo enlace.'
            )
            setVerifying(false)
            return
          }
          setRecoveryToken(data.session.access_token)
          setSessionReady(true)
          window.history.replaceState(null, '', url.pathname)
          setVerifying(false)
          return
        }

        const tokenHash = queryParams.get('token_hash')
        const typeParam = queryParams.get('type') as EmailOtpType | null
        if (tokenHash && typeParam) {
          const { data, error: otpError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: typeParam,
          })
          if (otpError || !data.session) {
            setLinkError(
              'El enlace de verificación es inválido o ha expirado. Solicita uno nuevo.'
            )
            setVerifying(false)
            return
          }
          setRecoveryToken(data.session.access_token)
          setSessionReady(true)
          window.history.replaceState(null, '', url.pathname)
          setVerifying(false)
          return
        }

        const accessToken = hashParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token')
        if (accessToken && refreshToken) {
          const { data, error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (sessionError || !data.session) {
            setLinkError(
              'No fue posible validar el token de recuperación. Solicita un nuevo enlace.'
            )
            setVerifying(false)
            return
          }
          setRecoveryToken(data.session.access_token)
          setSessionReady(true)
          window.history.replaceState(null, '', url.pathname)
          setVerifying(false)
          return
        }

        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (session) {
          setRecoveryToken(session.access_token)
          setSessionReady(true)
        } else {
          setLinkError(
            'No se detectó una sesión de recuperación válida. Solicita un nuevo enlace desde "¿Olvidaste tu contraseña?".'
          )
        }
      } catch {
        setLinkError('Ocurrió un error al validar el enlace de recuperación.')
      } finally {
        setVerifying(false)
      }
    }

    initRecoverySession()
  }, [])

  const validationCriteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }

  const isPasswordValid = Object.values(validationCriteria).every(Boolean)

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (!isPasswordValid) {
      setError('La contraseña no cumple con los requisitos mínimos de seguridad.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      await authService.updatePassword(password, recoveryToken)
      setSuccess(true)
      setTimeout(() => {
        router.push('/login')
      }, 2500)
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Error al actualizar la contraseña.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-white px-4 py-10 relative">
      <Link
        href="/login"
        className="absolute top-6 left-6 md:top-8 md:left-8 flex items-center gap-2 text-gray-500 hover:text-red-600 transition-colors font-medium bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full border border-gray-100 hover:border-red-200 shadow-sm hover:shadow-md z-10"
      >
        <ArrowLeft size={18} />
        <span className="hidden sm:inline">Volver al login</span>
        <span className="sm:hidden">Volver</span>
      </Link>

      <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-6">
        {/* Logo */}
        <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center shadow-md shadow-red-200">
          <span className="text-white text-2xl font-bold">P</span>
        </div>

        {/* Título */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Nueva Contraseña</h1>
          <p className="text-sm text-gray-500 mt-1">
            Por favor, escribe tu nueva contraseña segura.
          </p>
        </div>

        {verifying && (
          <div className="w-full py-8 flex flex-col items-center gap-3 text-gray-500 text-sm">
            <div className="w-6 h-6 border-2 border-red-200 border-t-red-600 rounded-full animate-spin" />
            <span>Validando enlace de recuperación...</span>
          </div>
        )}

        {!verifying && !sessionReady && (
          <div className="w-full bg-red-50 border border-red-200 text-red-800 text-sm px-5 py-5 rounded-2xl text-center flex flex-col items-center gap-3">
            <ShieldAlert className="text-red-600" size={28} />
            <p className="font-semibold">Enlace no válido o expirado</p>
            <p className="text-xs text-red-700">{linkError}</p>
            <Link
              href="/olvide-password"
              className="mt-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
            >
              Solicitar nuevo enlace
            </Link>
          </div>
        )}

        {!verifying && sessionReady && !success && (
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5 rounded-xl text-center"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-password" className="text-xs font-semibold text-gray-700 ml-1">
                Nueva contraseña
              </label>
              <div className="group flex items-center border-2 border-gray-200 rounded-xl px-3.5 py-2.5 gap-2.5 bg-gray-50/50 focus-within:bg-white focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-50 transition-all">
                <Lock className="text-gray-400 group-focus-within:text-red-500 transition-colors" size={18} />
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="flex-1 text-sm outline-none bg-transparent text-gray-900 placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
                <RequirementItem met={validationCriteria.length} label="Mín. 8 caracteres" />
                <RequirementItem met={validationCriteria.upper} label="Mayúscula" />
                <RequirementItem met={validationCriteria.lower} label="Minúscula" />
                <RequirementItem met={validationCriteria.number} label="Un número" />
                <RequirementItem met={validationCriteria.special} label="Carácter especial" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirm-password" className="text-xs font-semibold text-gray-700 ml-1">
                Confirmar nueva contraseña
              </label>
              <div className="group flex items-center border-2 border-gray-200 rounded-xl px-3.5 py-2.5 gap-2.5 bg-gray-50/50 focus-within:bg-white focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-50 transition-all">
                <Lock className="text-gray-400 group-focus-within:text-red-500 transition-colors" size={18} />
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="flex-1 text-sm outline-none bg-transparent text-gray-900 placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-[10px] font-bold text-red-500 ml-1">
                  Las contraseñas no coinciden
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !isPasswordValid || password !== confirmPassword}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-50 mt-2 shadow-lg shadow-red-600/20 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
                'Actualizando...'
              ) : (
                <>
                  Actualizar contraseña
                  <ShieldCheck size={18} />
                </>
              )}
            </button>
          </form>
        )}

        {!verifying && sessionReady && success && (
          <div className="w-full bg-green-50 border border-green-200 text-green-800 text-sm px-5 py-5 rounded-2xl text-center flex flex-col items-center gap-2.5 shadow-sm">
            <CheckCircle2 className="text-green-600" size={28} />
            <p className="font-semibold">¡Contraseña actualizada!</p>
            <p className="text-xs text-green-700">
              Redirigiendo al inicio de sesión...
            </p>
            <Link
              href="/login"
              className="mt-1 text-xs font-bold text-red-600 hover:underline"
            >
              Ir al login ahora
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}

function RequirementItem({ met, label }: { readonly met: boolean; readonly label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`h-1.5 w-1.5 rounded-full transition-colors ${
          met ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-gray-300'
        }`}
      />
      <span
        className={`text-[10px] font-bold transition-colors ${
          met ? 'text-emerald-600' : 'text-gray-400'
        }`}
      >
        {label}
      </span>
      {met && <CheckCircle2 size={10} className="text-emerald-500" />}
    </div>
  )
}
