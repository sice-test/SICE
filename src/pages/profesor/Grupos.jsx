import { useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext, useNavigate } from 'react-router-dom'
import {
  obtenerGruposConDetalle,
  obtenerMapaCalificacionesDocente,
  obtenerPromedioCoeval,
  obtenerEstadoAsignacion,
  finalizarAsignacion,
  reabrirAsignacion,
  guardarEstadosCoevaluacion,
  actualizarBloqueoCoevaluacionEstudiante,
  obtenerEstadoAutoevaluacion,
  configurarAutoevaluacion,
  obtenerMapaAutoevaluaciones
} from '../../lib/data.js'
import { obtenerRubrica, puntajeMaximo } from '../../lib/rubricas.js'
import {
  Eyebrow,
  StatCard,
  Badge,
  Button,
  Aviso,
  LoadingSkeleton
} from '../../components/ui/index.jsx'
import { useRealtimeRefresh } from '../../lib/realtime.js'
import GrupoCard from '../../components/profesor/GrupoCard.jsx'
import ControlCoevaluacion from '../../components/profesor/ControlCoevaluacion.jsx'
import ControlAutoevaluacion from '../../components/profesor/ControlAutoevaluacion.jsx'
import { notificar } from '../../lib/notifications.js'

export default function Grupos() {
  const { contexto, hemisemestreActivo } = useOutletContext()
  const navigate = useNavigate()

  const [grupos, setGrupos] = useState([])
  const [mapaCalif, setMapaCalif] = useState(new Map())
  const [mapaNotas, setMapaNotas] = useState(new Map())
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [estadoAsignacion, setEstadoAsignacion] = useState('abierta')
  const [guardandoEstado, setGuardandoEstado] = useState(false)
  const [guardandoCoeval, setGuardandoCoeval] = useState(false)
  const [estadosGuardados, setEstadosGuardados] = useState(new Map())
  // Copia síncrona de estadosGuardados para las recargas silenciosas.
  const estadosGuardadosRef = useRef(new Map())
  const [mensajeExito, setMensajeExito] = useState('')
  const [autoevaluacionHabilitada, setAutoevaluacionHabilitada] =
    useState(false)
  const [guardandoAutoevaluacion, setGuardandoAutoevaluacion] = useState(false)
  const [bloqueosEnCurso, setBloqueosEnCurso] = useState(new Set())
  const usaAsignacionAutonoma = [
    'Sistemas Digitales',
    'Plataformas de Hardware'
  ].includes(contexto?.materiaNombre)

  const realtimeSubscriptions = useMemo(
    () => [
      { event: '*', schema: 'public', table: 'grupo_miembros' },
      { event: '*', schema: 'public', table: 'grupo_temas' },
      { event: '*', schema: 'public', table: 'calificaciones_docente' },
      { event: '*', schema: 'public', table: 'coevaluaciones' },
      {
        event: '*',
        schema: 'public',
        table: 'configuracion_autoevaluacion',
        filter: `paralelo_id=eq.${contexto?.paraleloId}`
      },
      {
        event: '*',
        schema: 'public',
        table: 'paralelos',
        filter: `id=eq.${contexto?.paraleloId}`
      },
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
    onChange: ({ silent } = {}) => cargar(silent)
  })

  function fijarEstadosGuardados(mapa) {
    estadosGuardadosRef.current = mapa
    setEstadosGuardados(mapa)
  }

  async function cargar(silenciosa = false) {
    if (!silenciosa) setCargando(true)
    setError('')
    try {
      const [gs, estado, estadoAuto] = await Promise.all([
        obtenerGruposConDetalle(contexto.paraleloId, hemisemestreActivo.id),
        obtenerEstadoAsignacion(contexto.paraleloId, hemisemestreActivo.id),
        obtenerEstadoAutoevaluacion(contexto.paraleloId, hemisemestreActivo.id)
      ])
      // Conserva los grupos visibles aunque falle una consulta secundaria,
      // como calificaciones o promedios. En recargas silenciosas (realtime o
      // tras bloquear a un estudiante) se mantienen los cambios de
      // habilitación de grupos que el docente aún no ha guardado.
      const guardadosPrevios = estadosGuardadosRef.current
      setGrupos(prev => {
        if (!silenciosa) return gs
        const pendientes = new Map(
          prev
            .filter(
              g =>
                guardadosPrevios.has(g.id) &&
                Boolean(guardadosPrevios.get(g.id)) !==
                  Boolean(g.coevaluacionHabilitada)
            )
            .map(g => [g.id, g.coevaluacionHabilitada])
        )
        return gs.map(g =>
          pendientes.has(g.id)
            ? { ...g, coevaluacionHabilitada: pendientes.get(g.id) }
            : g
        )
      })
      fijarEstadosGuardados(
        new Map(gs.map(g => [g.id, Boolean(g.coevaluacionHabilitada)]))
      )
      setEstadoAsignacion(estado)
      setAutoevaluacionHabilitada(estadoAuto)
      const ids = gs.flatMap(g => g.miembros.map(m => m.usuarioId))
      const [mapa, rubricas] = await Promise.all([
        obtenerMapaCalificacionesDocente(ids, hemisemestreActivo.id),
        Promise.all([
          obtenerRubrica('CALIF_EXPOSITOR'),
          obtenerRubrica('CALIF_EVALUADOR'),
          obtenerRubrica('COEVAL_EXPOSITOR'),
          obtenerRubrica('COEVAL_EVALUADOR')
        ])
      ])
      const [rubricaExp, rubricaEval, rubricaCoevExp, rubricaCoevEval] =
        rubricas
      const maxDocExp = puntajeMaximo(rubricaExp)
      const maxDocEval = puntajeMaximo(rubricaEval)
      const maxCoevExp = puntajeMaximo(rubricaCoevExp)
      const maxCoevEval = puntajeMaximo(rubricaCoevEval)
      const mapaAutoevaluaciones = await obtenerMapaAutoevaluaciones(
        ids,
        hemisemestreActivo.id,
        [rubricaExp.id, rubricaEval.id, rubricaCoevExp.id, rubricaCoevEval.id]
      )
      const promediosPorEstudiante = new Map(
        await Promise.all(
          gs.flatMap(g =>
            g.miembros.map(async miembro => [
              miembro.usuarioId,
              await obtenerPromedioCoeval(
                g.id,
                hemisemestreActivo.id,
                miembro.rolGrupo === 'evaluador'
                  ? rubricaCoevEval.id
                  : rubricaCoevExp.id,
                miembro.usuarioId
              )
            ])
          )
        )
      )
      const notas = new Map()
      const totalEstudiantes = gs.reduce(
        (total, grupo) => total + grupo.miembros.length,
        0
      )
      gs.forEach(g => {
        const coevaluacionesEsperadas = totalEstudiantes - g.miembros.length
        g.miembros.forEach(m => {
          const calificaciones = mapa.get(m.usuarioId) ?? []
          const esEvaluador = m.rolGrupo === 'evaluador'
          const tipoRubricaDocente = esEvaluador
            ? 'CALIF_EVALUADOR'
            : 'CALIF_EXPOSITOR'
          const califActual = calificaciones.find(
            c => c.rubricas?.tipo === tipoRubricaDocente
          )
          const califOtroRol = calificaciones.find(
            c => c.rubricas?.tipo && c.rubricas.tipo !== tipoRubricaDocente
          )
          const calif = califActual ?? calificaciones[0]
          const maxDoc =
            calif?.rubricas?.rubrica_categorias?.length > 0
              ? puntajeMaximo(calif.rubricas)
              : esEvaluador
                ? maxDocEval
                : maxDocExp
          const maxCoev = esEvaluador ? maxCoevEval : maxCoevExp
          const promedio = promediosPorEstudiante.get(m.usuarioId)
          const autoevaluaciones = mapaAutoevaluaciones.get(m.usuarioId) ?? []
          const rubricaAutoDocente = esEvaluador ? rubricaEval : rubricaExp
          const rubricaAutoCoev = esEvaluador ? rubricaCoevEval : rubricaCoevExp
          const autoDocente = autoevaluaciones.find(
            a => a.rubrica_id === rubricaAutoDocente.id
          )
          const autoCoev = autoevaluaciones.find(
            a => a.rubrica_id === rubricaAutoCoev.id
          )
          const autoevaluacion =
            autoDocente && autoCoev
              ? (Number(autoDocente.puntaje) /
                  puntajeMaximo(rubricaAutoDocente)) *
                  70 +
                (Number(autoCoev.puntaje) / puntajeMaximo(rubricaAutoCoev)) * 30
              : null
          const docente = calif
            ? (calif.puntaje / maxDoc) * 100
            : null
          // Coevaluación bloqueada por el docente: el componente vale 0.
          const coevaluacion = m.coevaluacionBloqueada
            ? 0
            : promedio
              ? (promedio.promedio / maxCoev) * 100
              : null
          notas.set(m.usuarioId, {
            docente,
            calificacionActual: califActual ?? null,
            calificacionOtroRol: califOtroRol ?? null,
            coevaluacion,
            coevaluado:
              !m.coevaluacionBloqueada &&
              promedio !== null &&
              promedio.cantidad >= coevaluacionesEsperadas,
            final:
              docente !== null && coevaluacion !== null
                ? docente * 0.7 + coevaluacion * 0.3
                : null,
            autoevaluacion
          })
        })
      })
      setMapaCalif(mapa)
      setMapaNotas(notas)
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setCargando(false)
    }
  }

  async function cambiarEstadoAsignacion() {
    setGuardandoEstado(true)
    setError('')
    try {
      const estadoNuevo =
        estadoAsignacion === 'finalizada' ? 'abierta' : 'finalizada'
      if (estadoNuevo === 'finalizada') {
        await finalizarAsignacion(contexto.paraleloId, hemisemestreActivo.id)
      } else {
        await reabrirAsignacion(contexto.paraleloId, hemisemestreActivo.id)
      }
      setEstadoAsignacion(estadoNuevo)
      notificar.exito(
        estadoNuevo === 'finalizada'
          ? `La asignación de ${hemisemestreActivo.nombre} fue finalizada.`
          : `La asignación de ${hemisemestreActivo.nombre} fue reabierta.`
      )
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setGuardandoEstado(false)
    }
  }

  function handleToggleCheck(grupoId, habilitada) {
    setMensajeExito('')
    setError('')
    setGrupos(prev =>
      prev.map(g =>
        g.id === grupoId ? { ...g, coevaluacionHabilitada: habilitada } : g
      )
    )
  }

  async function handleToggleBloqueo(grupoId, miembro) {
    const bloqueada = !miembro.coevaluacionBloqueada
    const clave = `${grupoId}:${miembro.usuarioId}`
    setError('')
    setMensajeExito('')
    setBloqueosEnCurso(prev => new Set(prev).add(clave))
    try {
      await actualizarBloqueoCoevaluacionEstudiante({
        grupoId,
        usuarioId: miembro.usuarioId,
        hemisemestreId: hemisemestreActivo.id,
        bloqueada
      })
      setGrupos(prev =>
        prev.map(g =>
          g.id === grupoId
            ? {
                ...g,
                miembros: g.miembros.map(m =>
                  m.usuarioId === miembro.usuarioId
                    ? { ...m, coevaluacionBloqueada: bloqueada }
                    : m
                )
              }
            : g
        )
      )
      notificar.exito(
        bloqueada
          ? `Coevaluación bloqueada para ${miembro.nombre}.`
          : `Coevaluación desbloqueada para ${miembro.nombre}.`
      )
      await cargar(true)
    } catch (e) {
      const mensaje = `Error al cambiar la coevaluación del estudiante: ${e.message}`
      setError(mensaje)
      notificar.error(mensaje)
    } finally {
      setBloqueosEnCurso(prev => {
        const siguiente = new Set(prev)
        siguiente.delete(clave)
        return siguiente
      })
    }
  }

  function handleToggleTodas(habilitar) {
    setMensajeExito('')
    setError('')
    setGrupos(prev =>
      prev.map(g => ({ ...g, coevaluacionHabilitada: habilitar }))
    )
  }

  function handleDescartarCambios() {
    setGrupos(prev =>
      prev.map(g => ({
        ...g,
        coevaluacionHabilitada: Boolean(estadosGuardados.get(g.id))
      }))
    )
    setError('')
    setMensajeExito('')
  }

  async function handleGuardarCoeval() {
    if (!hayCambiosCoeval) return
    setGuardandoCoeval(true)
    setError('')
    setMensajeExito('')
    try {
      await guardarEstadosCoevaluacion(grupos, hemisemestreActivo.id)
      fijarEstadosGuardados(
        new Map(grupos.map(g => [g.id, Boolean(g.coevaluacionHabilitada)]))
      )
      setMensajeExito('Se guardaron correctamente los cambios de coevaluación.')
      notificar.exito('Cambios de coevaluación guardados.')
    } catch (e) {
      const mensaje = `Error al guardar coevaluaciones: ${e.message}`
      setError(mensaje)
      notificar.error(mensaje)
    } finally {
      setGuardandoCoeval(false)
    }
  }

  async function cambiarAutoevaluacion() {
    const nuevoEstado = !autoevaluacionHabilitada
    setGuardandoAutoevaluacion(true)
    setError('')
    setMensajeExito('')
    try {
      await configurarAutoevaluacion(
        contexto.paraleloId,
        hemisemestreActivo.id,
        nuevoEstado
      )
      setAutoevaluacionHabilitada(nuevoEstado)
      setMensajeExito(
        nuevoEstado
          ? 'La autoevaluación quedó habilitada para los estudiantes.'
          : 'La autoevaluación quedó cerrada.'
      )
      notificar.exito(
        nuevoEstado
          ? 'La autoevaluación quedó habilitada.'
          : 'La autoevaluación quedó cerrada.'
      )
    } catch (e) {
      const mensaje = `Error al cambiar autoevaluación: ${e.message}`
      setError(mensaje)
      notificar.error(mensaje)
    } finally {
      setGuardandoAutoevaluacion(false)
    }
  }

  if (cargando)
    return (
      <LoadingSkeleton
        variant="grupos"
        asignacionAutonoma={usaAsignacionAutonoma}
      />
    )
  if (error && grupos.length === 0) return <Aviso variant="red">{error}</Aviso>
  if (!contexto)
    return (
      <Aviso>
        No hay paralelo activo. Ve a Administración para configurar uno.
      </Aviso>
    )

  const totalEstudiantes = grupos.flatMap(g => g.miembros).length
  const totalCalificados = mapaCalif.size
  const pendientes = totalEstudiantes - totalCalificados
  const totalHabilitados = grupos.filter(g => g.coevaluacionHabilitada).length
  const hayCambiosCoeval = grupos.some(
    g =>
      Boolean(estadosGuardados.get(g.id)) !== Boolean(g.coevaluacionHabilitada)
  )

  return (
    <div className={hayCambiosCoeval ? 'pb-20 md:pb-0' : ''}>
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
        <div className="flex-1 min-w-[280px]">
          <Eyebrow>
            {hemisemestreActivo?.nombre} · {contexto.etiqueta}
          </Eyebrow>
          <h1>Grupos y temas</h1>
          <p className="text-sm text-ink-soft mt-1">
            Selecciona un integrante para registrar o editar su calificación.
            Habilita la coevaluación conforme los grupos vayan exponiendo. Si
            un estudiante no presentó con su grupo, bloquea su coevaluación de
            forma individual.
          </p>
          {usaAsignacionAutonoma ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Badge
                variant={estadoAsignacion === 'finalizada' ? 'ok' : 'pending'}
              >
                Asignación{' '}
                {estadoAsignacion === 'finalizada' ? 'finalizada' : 'abierta'}
              </Badge>
              <Button
                size="sm"
                variant={
                  estadoAsignacion === 'finalizada' ? 'outline' : 'primary'
                }
                onClick={cambiarEstadoAsignacion}
                disabled={guardandoEstado}
              >
                {guardandoEstado
                  ? 'Guardando…'
                  : estadoAsignacion === 'finalizada'
                    ? 'Reabrir asignación'
                    : 'Finalizar asignación'}
              </Button>
            </div>
          ) : (
            <p className="mt-4 text-xs text-ink-soft">
              La asignación autónoma todavía no está disponible para esta
              materia.
            </p>
          )}
        </div>

        {/* <Button
          size="sm"
          variant="outline"
          onClick={cargar}
          disabled={cargando || guardandoCoeval}
          title="Actualizar grupos y calificaciones"
        >
          <RefreshIcon className="w-4 h-4" /> Actualizar
        </Button> */}
      </div>

      {error && (
        <Aviso variant="red" dismissible>
          {error}
        </Aviso>
      )}

      {mensajeExito && (
        <Aviso variant="green" dismissible>
          {mensajeExito}
        </Aviso>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard value={grupos.length} label="Grupos activos" acento="gold" />
        <StatCard value={totalEstudiantes} label="Estudiantes" acento="green" />
        <StatCard value={pendientes} label="Por calificar" acento="red" />
        <StatCard
          value={`${totalHabilitados}/${grupos.length}`}
          label="Coevaluación activa"
          acento={totalHabilitados > 0 ? 'green' : 'gold'}
        />
      </div>

      {/* Barra de control y guardado de coevaluación */}
      {grupos.length > 0 && (
        <ControlCoevaluacion
          totalGrupos={grupos.length}
          totalHabilitados={totalHabilitados}
          hayCambios={hayCambiosCoeval}
          guardando={guardandoCoeval}
          onToggleTodas={handleToggleTodas}
          onDescartar={handleDescartarCambios}
          onGuardar={handleGuardarCoeval}
        />
      )}

      <ControlAutoevaluacion
        habilitada={autoevaluacionHabilitada}
        guardando={guardandoAutoevaluacion}
        onCambiar={cambiarAutoevaluacion}
      />

      {grupos.length === 0 ? (
        <Aviso>
          No hay grupos en este hemisemestre todavía.{' '}
          <button
            className="underline font-semibold"
            onClick={() => navigate('/profesor/admin')}
          >
            Ir a Administración
          </button>{' '}
          para armarlos.
        </Aviso>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {grupos.map(g => (
            <GrupoCard
              key={g.id}
              grupo={g}
              mapaCalif={mapaCalif}
              mapaNotas={mapaNotas}
              esModificado={
                Boolean(estadosGuardados.get(g.id)) !==
                Boolean(g.coevaluacionHabilitada)
              }
              disabledCoevaluacion={guardandoCoeval}
              onToggleCheck={handleToggleCheck}
              onToggleBloqueo={miembro => handleToggleBloqueo(g.id, miembro)}
              bloqueoEnCurso={usuarioId =>
                bloqueosEnCurso.has(`${g.id}:${usuarioId}`)
              }
              onCalificar={(personaId, nombreEstudiante, rolGrupo) =>
                navigate(`/profesor/calificar/${personaId}`, {
                  state: {
                    nombreEstudiante,
                    grupoId: g.id,
                    grupoNumero: g.numero,
                    tema: g.tema,
                    rolGrupo,
                    hemisemestreId: hemisemestreActivo.id,
                    hemisemestreNombre: hemisemestreActivo.nombre,
                    paraleloId: contexto.paraleloId
                  }
                })
              }
              onVerAutoevaluacion={(personaId, nombreEstudiante, rolGrupo) =>
                navigate(`/profesor/autoevaluacion/${personaId}`, {
                  state: {
                    estudianteId: personaId,
                    nombreEstudiante,
                    grupoNumero: g.numero,
                    rolGrupo,
                    hemisemestreId: hemisemestreActivo.id,
                    hemisemestreNombre: hemisemestreActivo.nombre
                  }
                })
              }
            />
          ))}
        </div>
      )}

    </div>
  )
}
