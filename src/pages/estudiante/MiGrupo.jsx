import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  asignarEstudianteGrupo,
  etiquetaHemisemestre,
  obtenerGruposConDetalle,
  obtenerCalificacionesDocente
} from '../../lib/data.js'
import {
  Eyebrow,
  Panel,
  Aviso,
  Badge,
  LoadingSkeleton
} from '../../components/ui/index.jsx'
import { notificar } from '../../lib/notifications.js'
import { useRealtimeRefresh } from '../../lib/realtime.js'
import TarjetaAsignacionGrupo from '../../components/estudiante/TarjetaAsignacionGrupo.jsx'

export default function MiGrupo() {
  const { perfil } = useAuth()
  const { contexto, hemisemestreActivo, hemisemestres, recargarContexto } =
    useOutletContext()
  const [grupos, setGrupos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [grupoGuardandoId, setGrupoGuardandoId] = useState(null)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [borradores, setBorradores] = useState({})

  // Por defecto la elección se aplica en ambos hemisemestres, salvo que el
  // estudiante ya tenga asignaciones distintas en cada uno.
  const otroHemi = (hemisemestres ?? []).find(
    h => h.id !== hemisemestreActivo?.id
  )
  const puedeAplicarAmbos = otroHemi?.estado_asignacion !== 'finalizada'
  const membresiaOtroHemi = otroHemi
    ? contexto?.membresias?.[otroHemi.id]
    : null
  const asignacionCompartida = mismaMembresia(
    contexto?.membresias?.[hemisemestreActivo?.id],
    membresiaOtroHemi
  )
  const [aplicarAmbos, setAplicarAmbos] = useState(asignacionCompartida)
  useEffect(() => {
    setAplicarAmbos(asignacionCompartida)
  }, [hemisemestreActivo?.id, asignacionCompartida])

  const realtimeSubscriptions = useMemo(
    () => [
      { event: '*', schema: 'public', table: 'grupo_miembros' },
      { event: '*', schema: 'public', table: 'grupos' },
      { event: '*', schema: 'public', table: 'grupo_temas' },
      {
        event: '*',
        schema: 'public',
        table: 'hemisemestres',
        filter: `paralelo_id=eq.${contexto?.paraleloId}`
      }
    ],
    [contexto?.paraleloId]
  )

  useEffect(() => {
    if (!contexto || !hemisemestreActivo) {
      setCargando(false)
      return
    }
    cargar()
  }, [contexto?.paraleloId, hemisemestreActivo?.id])

  useRealtimeRefresh({
    subscriptions: realtimeSubscriptions,
    enabled: Boolean(contexto?.paraleloId && hemisemestreActivo?.id),
    onChange: ({ silent } = {}) =>
      Promise.all([cargar(silent), recargarContexto?.(false)])
  })

  async function cargar(silenciosa = false) {
    if (!silenciosa) setCargando(true)
    setError('')
    try {
      const nuevosGrupos = await obtenerGruposConDetalle(
        contexto.paraleloId,
        hemisemestreActivo.id
      )
      setGrupos(nuevosGrupos)
      setBorradores(
        Object.fromEntries(
          nuevosGrupos.map(grupo => {
            const miembro = grupo.miembros.find(m => m.usuarioId === perfil?.id)
            return [
              grupo.id,
              {
                rol: miembro?.rolGrupo ?? 'expositor',
                lider: miembro?.lider ?? false
              }
            ]
          })
        )
      )
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setCargando(false)
    }
  }

  const miGrupo = useMemo(
    () =>
      grupos.find(g => g.miembros.some(m => m.usuarioId === perfil?.id)) ??
      null,
    [grupos, perfil?.id]
  )
  const abierta = hemisemestreActivo?.estado_asignacion !== 'finalizada'

  async function guardarAsignacion(grupoId) {
    const borrador = borradores[grupoId] ?? {
      rol: 'expositor',
      lider: false
    }
    setGrupoGuardandoId(grupoId)
    setError('')
    setExito('')
    try {
      const hemisemestresDestino =
        (aplicarAmbos && puedeAplicarAmbos) || !otroHemi
          ? hemisemestres ?? []
          : [hemisemestreActivo]
      const rolesCalificados = []
      for (const hemi of hemisemestresDestino) {
        const membresia = contexto.membresias?.[hemi.id]
        if (membresia?.rolGrupo === borrador.rol) continue
        const calificaciones = await obtenerCalificacionesDocente(
          perfil.id,
          hemi.id
        )
        if (calificaciones.length > 0) rolesCalificados.push(hemi.nombre)
      }

      if (
        rolesCalificados.length > 0 &&
        !window.confirm(
          `Ya tienes una calificación docente en ${rolesCalificados.join(', ')}. ` +
            'El cambio de rol conservará esa nota con su rúbrica original y el docente será avisado. ¿Deseas continuar?'
        )
      ) {
        return
      }

      await asignarEstudianteGrupo({
        paraleloId: contexto.paraleloId,
        grupoId,
        rolGrupo: borrador.rol,
        lider: borrador.lider,
        hemisemestreId:
          (aplicarAmbos && puedeAplicarAmbos) || !otroHemi
            ? null
            : hemisemestreActivo.id
      })
      await Promise.all([cargar(true), recargarContexto?.(false)])
      setExito('Tu asignación se guardó correctamente.')
      notificar.exito('Tu asignación se guardó correctamente.')
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setGrupoGuardandoId(null)
    }
  }

  function actualizarBorrador(grupoId, cambios) {
    setBorradores(prev => ({
      ...prev,
      [grupoId]: {
        ...(prev[grupoId] ?? { rol: 'expositor', lider: false }),
        ...cambios
      }
    }))
  }

  if (cargando)
    return (
      <LoadingSkeleton
        variant="mi-grupo"
        conAsignacion={Boolean(contexto?.grupoId)}
        abierta={abierta}
        conAplicarAmbos={abierta && Boolean(otroHemi) && puedeAplicarAmbos}
      />
    )
  if (error && grupos.length === 0) return <Aviso variant="red">{error}</Aviso>
  if (!contexto)
    return (
      <Aviso>
        Todavía no estás matriculado en ningún paralelo. Consulta con tu
        profesor.
      </Aviso>
    )

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
        <div>
          <Eyebrow>
            {hemisemestreActivo?.nombre} · {contexto.etiqueta}
          </Eyebrow>
          <h1>Asignación de grupos</h1>
          <p className="text-sm text-ink-soft mt-1">
            {abierta
              ? 'Escoge un grupo, tu rol y si serás su líder. Tu grupo y rol pueden ser distintos en cada hemisemestre. Puedes cambiar tu elección mientras la etapa esté abierta.'
              : 'La etapa de asignación fue finalizada por el profesor.'}
          </p>
        </div>
        {/* <Button
          size="sm"
          variant="outline"
          onClick={cargar}
          disabled={cargando}
          title="Actualizar lista de grupos habilitados"
        >
          <RefreshIcon className="w-4 h-4" /> Actualizar
        </Button> */}
      </div>

      {error && <Aviso variant="red">{error}</Aviso>}
      {exito && (
        <Aviso variant="green" dismissible>
          {exito}
        </Aviso>
      )}

      {miGrupo && (
        <Panel>
          <p className="text-xs font-semibold text-ink-soft uppercase tracking-wide">
            Tu asignación actual
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <strong>Grupo {miGrupo.numero}</strong>
            <Badge
              variant={
                miembroActual(miGrupo, perfil?.id)?.rolGrupo === 'evaluador'
                  ? 'ok'
                  : 'info'
              }
            >
              {miembroActual(miGrupo, perfil?.id)?.rolGrupo === 'evaluador'
                ? 'Evaluador'
                : 'Expositor'}
            </Badge>
            {miembroActual(miGrupo, perfil?.id)?.lider && (
              <Badge variant="pending">Líder</Badge>
            )}
          </div>
          {otroHemi && !asignacionCompartida && (
            <p className="text-xs text-ink-soft mt-2">
              En {etiquetaHemisemestre(otroHemi)}:{' '}
              {membresiaOtroHemi
                ? `Grupo ${
                    grupos.find(g => g.id === membresiaOtroHemi.grupoId)
                      ?.numero ?? '—'
                  } · ${
                    membresiaOtroHemi.rolGrupo === 'evaluador'
                      ? 'Evaluador'
                      : 'Expositor'
                  }${membresiaOtroHemi.lider ? ' · Líder' : ''}`
                : 'sin grupo'}
            </p>
          )}
        </Panel>
      )}

      {abierta && otroHemi && puedeAplicarAmbos && (
        <label className="inline-flex items-center gap-2 mb-4 cursor-pointer text-sm font-semibold text-ink-mid">
          <input
            type="checkbox"
            checked={aplicarAmbos}
            onChange={e => setAplicarAmbos(e.target.checked)}
            className="w-4 h-4 accent-gold"
          />
          Aplicar mi elección también en {etiquetaHemisemestre(otroHemi)}
        </label>
      )}
      {abierta && otroHemi && !puedeAplicarAmbos && (
        <p className="mb-4 text-xs text-ink-soft">
          La asignación de {etiquetaHemisemestre(otroHemi)} ya fue finalizada;
          los cambios se aplicarán solo a {etiquetaHemisemestre(hemisemestreActivo)}.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {grupos.map(grupo => {
          const borrador = borradores[grupo.id] ?? {
            rol: 'expositor',
            lider: false
          }
          const soyMiembro = grupo.miembros.some(
            m => m.usuarioId === perfil?.id
          )
          return (
            <TarjetaAsignacionGrupo
              key={grupo.id}
              grupo={grupo}
              borrador={borrador}
              abierta={abierta}
              soyMiembro={soyMiembro}
              guardando={grupoGuardandoId !== null}
              onActualizar={cambios => actualizarBorrador(grupo.id, cambios)}
              onGuardar={() => guardarAsignacion(grupo.id)}
            />
          )
        })}
      </div>
    </div>
  )
}

function miembroActual(grupo, usuarioId) {
  return grupo.miembros.find(m => m.usuarioId === usuarioId)
}

function mismaMembresia(a, b) {
  if (!a && !b) return true
  if (!a || !b) return false
  return (
    a.grupoId === b.grupoId &&
    a.rolGrupo === b.rolGrupo &&
    Boolean(a.lider) === Boolean(b.lider)
  )
}
