'use client'

import { useState, type SyntheticEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import { authService } from '@/services/api/authService'

export default function OlvidePasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Por favor ingresa tu correo electrónico.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const result = await authService.resetPassword(trimmed)
      setSuccessMessage(result.message)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error al procesar la solicitud de recuperación.'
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
          <h1 className="text-2xl font-bold text-gray-900">Recuperar Contraseña</h1>
          <p className="text-sm text-gray-500 mt-1">
            Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
          </p>
        </div>

        {/* Formulario / Confirmación */}
        {!successMessage ? (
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
              <label htmlFor="recovery-email" className="text-xs font-semibold text-gray-700 ml-1">
                Correo Electrónico
              </label>
              <div className="group flex items-center border-2 border-gray-200 rounded-xl px-3.5 py-2.5 gap-2.5 bg-gray-50/50 focus-within:bg-white focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-50 transition-all">
                <Mail className="text-gray-400 group-focus-within:text-red-500 transition-colors" size={18} />
                <input
                  id="recovery-email"
                  type="email"
                  placeholder="tu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="flex-1 text-sm outline-none bg-transparent text-gray-900 placeholder:text-gray-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-50 mt-2 shadow-lg shadow-red-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Enviar enlace de recuperación'
              )}
            </button>
          </form>
        ) : (
          <div className="w-full bg-green-50 border border-green-200 text-green-800 text-sm px-5 py-5 rounded-2xl text-center flex flex-col items-center gap-2.5 shadow-sm">
            <CheckCircle2 className="text-green-600" size={28} />
            <p className="font-semibold">Solicitud enviada</p>
            <p className="text-xs text-green-700 leading-relaxed">
              {successMessage} Revisa tu bandeja de entrada o la carpeta de spam.
            </p>
            <Link
              href="/login"
              className="mt-2 text-xs font-bold text-red-600 hover:underline"
            >
              Volver a iniciar sesión
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
