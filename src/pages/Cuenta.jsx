import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { cambiarPasswordPropia } from '../lib/auth.js'
import { notificar } from '../lib/notifications.js'
import {
  Aviso,
  Button,
  Campo,
  Eyebrow,
  Input,
  Panel,
  Spinner
} from '../components/ui/index.jsx'
import LockIcon from '@mui/icons-material/Lock'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

const PASSWORD_MINIMA = 8

export default function Cuenta() {
  const { sesion } = useAuth()
  const [passwordActual, setPasswordActual] = useState('')
  const [passwordNueva, setPasswordNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [mostrarPasswordActual, setMostrarPasswordActual] = useState(false)
  const [mostrarPasswordNueva, setMostrarPasswordNueva] = useState(false)
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setExito(false)

    if (passwordNueva.length < PASSWORD_MINIMA) {
      const mensaje = `La nueva contraseña debe tener al menos ${PASSWORD_MINIMA} caracteres.`
      setError(mensaje)
      notificar.aviso(mensaje)
      return
    }
    if (passwordNueva !== confirmacion) {
      const mensaje = 'La confirmación no coincide con la nueva contraseña.'
      setError(mensaje)
      notificar.aviso(mensaje)
      return
    }
    if (passwordNueva === passwordActual) {
      const mensaje = 'La nueva contraseña debe ser diferente de la actual.'
      setError(mensaje)
      notificar.aviso(mensaje)
      return
    }

    setProcesando(true)
    try {
      await cambiarPasswordPropia({
        email: sesion.user.email,
        passwordActual,
        passwordNueva
      })
      setPasswordActual('')
      setPasswordNueva('')
      setConfirmacion('')
      setExito(true)
      notificar.exito('Tu contraseña se actualizó correctamente.')
    } catch (e) {
      const mensaje = e.message ?? 'No se pudo cambiar la contraseña.'
      setError(mensaje)
      notificar.error(mensaje)
    } finally {
      setProcesando(false)
    }
  }

  return (
    <div className="max-w-xl">
      <div className="mb-7">
        <Eyebrow>Seguridad</Eyebrow>
        <h1>Mi cuenta</h1>
        <p className="text-sm text-ink-soft mt-1">
          Cambia tu contraseña para mantener tu cuenta protegida.
        </p>
      </div>

      <Panel>
        <div className="flex items-center gap-2 mb-5">
          <LockIcon className="w-5 h-5 text-sice-green dark:text-emerald-300" />
          <h2 className="text-lg font-display font-bold">Cambiar contraseña</h2>
        </div>

        {exito && (
          <Aviso variant="green">
            <CheckCircleIcon className="w-4 h-4 inline align-text-bottom mr-1" />
            Tu contraseña se actualizó correctamente.
          </Aviso>
        )}
        {error && <Aviso variant="red">{error}</Aviso>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Campo label="Contraseña actual">
            <div className="relative">
              <Input
                type={mostrarPasswordActual ? 'text' : 'password'}
                value={passwordActual}
                onChange={e => setPasswordActual(e.target.value)}
                autoComplete="current-password"
                className="pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setMostrarPasswordActual(valor => !valor)}
                aria-label={
                  mostrarPasswordActual
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                title={
                  mostrarPasswordActual
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 p-0 inline-flex items-center justify-center rounded-sm border border-transparent bg-transparent"
              >
                {mostrarPasswordActual ? (
                  <VisibilityOffIcon className="w-5 h-5" />
                ) : (
                  <VisibilityIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </Campo>
          <Campo
            label="Nueva contraseña"
            hint={`Mínimo ${PASSWORD_MINIMA} caracteres.`}
          >
            <div className="relative">
              <Input
                type={mostrarPasswordNueva ? 'text' : 'password'}
                value={passwordNueva}
                onChange={e => setPasswordNueva(e.target.value)}
                autoComplete="new-password"
                minLength={PASSWORD_MINIMA}
                className="pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setMostrarPasswordNueva(valor => !valor)}
                aria-label={
                  mostrarPasswordNueva
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                title={
                  mostrarPasswordNueva
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 p-0 inline-flex items-center justify-center rounded-sm border border-transparent bg-transparent"
              >
                {mostrarPasswordNueva ? (
                  <VisibilityOffIcon className="w-5 h-5" />
                ) : (
                  <VisibilityIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </Campo>
          <Campo label="Confirmar nueva contraseña">
            <div className="relative">
              <Input
                type={mostrarConfirmacion ? 'text' : 'password'}
                value={confirmacion}
                onChange={e => setConfirmacion(e.target.value)}
                autoComplete="new-password"
                minLength={PASSWORD_MINIMA}
                className="pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setMostrarConfirmacion(valor => !valor)}
                aria-label={
                  mostrarConfirmacion
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                title={
                  mostrarConfirmacion
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 p-0 inline-flex items-center justify-center rounded-sm border border-transparent bg-transparent"
              >
                {mostrarConfirmacion ? (
                  <VisibilityOffIcon className="w-5 h-5" />
                ) : (
                  <VisibilityIcon className="w-5 h-5" />
                )}
              </button>
            </div>
          </Campo>
          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={procesando}>
              {procesando ? (
                <>
                  <Spinner className="w-4 h-4" /> Actualizando…
                </>
              ) : (
                'Actualizar contraseña'
              )}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  )
}
