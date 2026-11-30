import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Aviso, Badge, Button, Spinner } from '../../../components/ui/index.jsx'
import {
  finalizarHemisemestre,
  obtenerEstadoAsignacion,
  obtenerEstadoAutoevaluacion,
  obtenerGruposConDetalle
} from '../../../lib/data.js'
import { notificar } from '../../../lib/notifications.js'
import { useRealtimeRefresh } from '../../../lib/realtime.js'

export default function FinalizarHemisemestre() {
  const { contexto, hemisemestreActivo } = useOutletContext()
  const [grupos, setGrupos] = useState([])
  const [estadoAsignacion, setEstadoAsignacion] = useState('abierta')
  const [autoevaluacionHabilitada, setAutoevaluacionHabilitada] =
    useState(false)
  const [cargando, setCargando] = useState(true)
  const [finalizando, setFinalizando] = useState(false)
  const [error, setError] = useState('')

  const paraleloId = contexto?.paraleloId
  const hemisemestreId = hemisemestreActivo?.id
  const suscripciones = useMemo(
    () => [
      { event: '*', schema: 'public', table: 'grupo_temas' },
      {
        event: '*',
        schema: 'public',
        table: 'configuracion_autoevaluacion',
        filter: `paralelo_id=eq.${paraleloId}`
      },
      {
        event: '*',
        schema: 'public',
        table: 'hemisemestres',
        filter: `paralelo_id=eq.${paraleloId}`
      }
    ],
    [paraleloId]
  )

  useEffect(() => {
    if (!paraleloId || !hemisemestreId) {
      setCargando(false)
      return
    }
    cargar()
  }, [paraleloId, hemisemestreId])

  useRealtimeRefresh({
    subscriptions: suscripciones,
    enabled: Boolean(paraleloId && hemisemestreId),
    onChange: ({ silent } = {}) => cargar(silent)
  })

  async function cargar(silenciosa = false) {
    if (!silenciosa) setCargando(true)
    setError('')
    try {
      const [nuevosGrupos, estado, estadoAuto] = await Promise.all([
        obtenerGruposConDetalle(paraleloId, hemisemestreId),
        obtenerEstadoAsignacion(paraleloId, hemisemestreId),
        obtenerEstadoAutoevaluacion(paraleloId, hemisemestreId)
      ])
      setGrupos(nuevosGrupos)
      setEstadoAsignacion(estado)
      setAutoevaluacionHabilitada(estadoAuto)
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setCargando(false)
    }
  }

  const totalCoevaluacionesHabilitadas = grupos.filter(
    grupo => grupo.coevaluacionHabilitada
  ).length
  const hayPendientes =
    estadoAsignacion !== 'finalizada' ||
    totalCoevaluacionesHabilitadas > 0 ||
    autoevaluacionHabilitada

  async function confirmarFinalizacion() {
    const pendientes = []
    const cerradas = []

    if (estadoAsignacion === 'finalizada') {
      cerradas.push('asignación')
    } else {
      pendientes.push('cerrar asignación')
    }
    if (totalCoevaluacionesHabilitadas > 0) {
      pendientes.push(
        `deshabilitar coevaluaciones de ${totalCoevaluacionesHabilitadas} grupo(s)`
      )
    } else {
      cerradas.push('coevaluaciones')
    }
    if (autoevaluacionHabilitada) {
      pendientes.push('deshabilitar autoevaluación')
    } else {
      cerradas.push('autoevaluación')
    }

    const resumen = [
      `Se finalizará ${hemisemestreActivo.nombre}.`,
      '',
      ...pendientes.map(accion => `• ${accion}`),
      ...(cerradas.length ? ['', `Ya cerradas: ${cerradas.join(', ')}.`] : []),
      '',
      'La operación se aplicará de forma atómica. ¿Deseas continuar?'
    ].join('\n')
    if (!window.confirm(resumen)) return

    setFinalizando(true)
    setError('')
    try {
      await finalizarHemisemestre(paraleloId, hemisemestreId)
      await cargar(true)
      notificar.exito(
        `${hemisemestreActivo.nombre} fue finalizado correctamente.`
      )
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setFinalizando(false)
    }
  }

  if (!contexto || !hemisemestreActivo) {
    return (
      <Aviso>
        Selecciona un paralelo y un hemisemestre para revisar su estado.
      </Aviso>
    )
  }

  if (cargando)
    return (
      <div className="flex items-center justify-center gap-2 h-64 text-sm text-ink-soft">
        <Spinner className="w-4 h-4" /> Cargando…
      </div>
    )

  return (
    <div>
      <div className="mb-6">
        <p className="mb-1 text-xs text-ink-soft">{contexto.etiqueta}</p>
        <h2>Finalizar hemisemestre</h2>
        <p className="mt-1 text-sm text-ink-soft">
          La operación afectará solo a este hemisemestre. Solo se cerrarán las
          etapas que todavía están abiertas; si una validación falla, no se
          aplicará ningún cambio.
        </p>
        <div className="mt-2">
          <Badge variant="info">{hemisemestreActivo.nombre}</Badge>
        </div>
      </div>

      {error && (
        <Aviso variant="red" dismissible>
          {error}
        </Aviso>
      )}

      <div className="mb-6 rounded-DEFAULT border border-black/10 bg-white p-4 shadow-card dark:border-white/10 dark:bg-slate-800">
        <ul className="mb-5 space-y-3 text-sm">
          <li className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Asignación de grupos:</span>
            <Badge
              variant={estadoAsignacion === 'finalizada' ? 'ok' : 'pending'}
            >
              {estadoAsignacion === 'finalizada' ? 'Cerrada' : 'Abierta'}
            </Badge>
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Coevaluaciones:</span>
            <Badge
              variant={totalCoevaluacionesHabilitadas === 0 ? 'ok' : 'pending'}
            >
              {totalCoevaluacionesHabilitadas === 0
                ? 'Todas deshabilitadas'
                : `${totalCoevaluacionesHabilitadas} grupo(s) habilitado(s)`}
            </Badge>
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Autoevaluación:</span>
            <Badge variant={autoevaluacionHabilitada ? 'pending' : 'ok'}>
              {autoevaluacionHabilitada ? 'Habilitada' : 'Deshabilitada'}
            </Badge>
          </li>
        </ul>
        {hayPendientes ? (
          <Button onClick={confirmarFinalizacion} disabled={finalizando}>
            {finalizando ? 'Finalizando…' : 'Finalizar hemisemestre'}
          </Button>
        ) : (
          <Badge variant="ok">Todas las etapas están cerradas</Badge>
        )}
      </div>
    </div>
  )
}
