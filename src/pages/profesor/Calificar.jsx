import { useEffect, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  obtenerRubrica,
  puntajeMaximo,
  leerRespuestas
} from '../../lib/rubricas.js'
import {
  obtenerCalificacionDocente,
  obtenerCalificacionesDocente,
  guardarCalificacionDocente
} from '../../lib/data.js'
import RubricaForm, { calcularPuntaje } from '../../components/evaluacion/RubricaForm.jsx'
import {
  Eyebrow,
  Aviso,
  Button,
  Campo,
  Textarea,
  Spinner,
  LoadingSkeleton
} from '../../components/ui/index.jsx'
import SaveIcon from '@mui/icons-material/Save'
import VolverLink from '../../components/shared/VolverLink.jsx'
import { notificar } from '../../lib/notifications.js'

export default function Calificar() {
  const { estudianteId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const { perfil } = useAuth()

  // state viene de navigate(..., { state: { grupoId, grupoNumero, tema, rolGrupo,
  //   hemisemestreId, hemisemestreNombre, paraleloId } })
  const {
    grupoId,
    grupoNumero,
    tema,
    rolGrupo,
    hemisemestreId,
    hemisemestreNombre
  } = state ?? {}

  const [rubrica, setRubrica] = useState(null)
  const [seleccionadas, setSeleccionadas] = useState(new Map()) // criterioId → opcionId
  const [comentario, setComentario] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState(false)
  const [calificacionRolAnterior, setCalificacionRolAnterior] =
    useState(null)

  // Nombre del estudiante — lo recuperamos del state o lo mostramos como ID
  const nombreEstudiante = state?.nombreEstudiante ?? estudianteId

  useEffect(() => {
    if (!rolGrupo || !hemisemestreId) {
      setError('Faltan datos de navegación. Vuelve a la lista de grupos.')
      setCargando(false)
      return
    }
    cargar()
  }, [estudianteId, hemisemestreId, rolGrupo])

  async function cargar() {
    setCargando(true)
    setError('')
    setCalificacionRolAnterior(null)
    try {
      const tipo =
        rolGrupo === 'evaluador' ? 'CALIF_EVALUADOR' : 'CALIF_EXPOSITOR'
      const r = await obtenerRubrica(tipo)
      setRubrica(r)

      const existente = await obtenerCalificacionDocente(
        estudianteId,
        hemisemestreId,
        r.id
      )
      const calificaciones = await obtenerCalificacionesDocente(
        estudianteId,
        hemisemestreId
      )
      for (const calificacion of calificaciones) {
        if (calificacion.rubrica_id === r.id) continue
        if (calificacion.rubricas?.tipo !== r.tipo) {
          setCalificacionRolAnterior({
            ...calificacion,
            tipo: calificacion.rubricas?.tipo
          })
          break
        }
      }
      if (existente) {
        // Reconstruir el Map desde el JSONB { criterioId: opcionId }
        const m = new Map(Object.entries(existente.respuestas))
        setSeleccionadas(m)
        setComentario(existente.comentario ?? '')
      }
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setCargando(false)
    }
  }

  async function handleGuardar() {
    if (!rubrica) return
    const { respuestas, completo, puntaje } = leerRespuestas(
      rubrica,
      seleccionadas
    )
    if (!completo) {
      const mensaje = 'Falta seleccionar una opción en algún criterio.'
      setError(mensaje)
      notificar.aviso(mensaje)
      return
    }

    setGuardando(true)
    setError('')
    try {
      await guardarCalificacionDocente({
        profesorId: perfil.id,
        estudianteId,
        grupoId,
        hemisemestreId,
        rubricaId: rubrica.id,
        respuestas,
        puntaje,
        comentario: comentario.trim() || null
      })
      setExito(true)
      notificar.exito('Calificación guardada correctamente.')
      setTimeout(() => navigate(-1), 900)
    } catch (e) {
      setError(e.message)
      notificar.error(e)
    } finally {
      setGuardando(false)
    }
  }

  const completo = rubrica?.rubrica_categorias.every(cat =>
    cat.rubrica_criterios.every(crit => seleccionadas.has(crit.id))
  )

  if (cargando) return <LoadingSkeleton variant="calificar" rol={rolGrupo} />
  if (error && !rubrica) return <Aviso variant="red">{error}</Aviso>

  const max = rubrica ? puntajeMaximo(rubrica) : 0
  const pts = rubrica ? calcularPuntaje(rubrica, seleccionadas) : 0

  return (
    <div>
      {/* Breadcrumb */}
      <VolverLink onClick={() => navigate(-1)} />

      {/* Encabezado */}
      <div className="mb-6">
        <Eyebrow>
          {hemisemestreNombre} · Grupo {grupoNumero}
          {rolGrupo
            ? ` · ${rolGrupo === 'evaluador' ? 'Evaluador' : 'Expositor'}`
            : ''}
        </Eyebrow>
        <h1 className="leading-tight">{nombreEstudiante}</h1>
        {tema && <p className="text-sm text-ink-soft mt-1">Tema: {tema}</p>}
      </div>

      {/* {rubrica?.nota_especial && <Aviso>{rubrica.nota_especial}</Aviso>} */}

      {error && <Aviso variant="red">{error}</Aviso>}
      {calificacionRolAnterior && (
        <Aviso variant="amber">
          Este estudiante ya fue calificado con el rol{' '}
          {calificacionRolAnterior.tipo === 'CALIF_EVALUADOR'
            ? 'Evaluador'
            : 'Expositor'}{' '}
          ({calificacionRolAnterior.puntaje} pts). Esa nota y su rúbrica se
          conservarán; esta calificación se guardará por separado para el rol
          actual.
        </Aviso>
      )}
      {exito && <Aviso variant="green">Calificación guardada.</Aviso>}

      <div className="bg-white dark:bg-slate-800 border border-black/[0.11] dark:border-white/10 rounded-DEFAULT shadow-card p-5 md:p-6">
        {rubrica && (
          <RubricaForm
            rubrica={rubrica}
            seleccionadas={seleccionadas}
            onCambio={(critId, opId) =>
              setSeleccionadas(prev => new Map(prev).set(critId, opId))
            }
          />
        )}

        {/* Campo de retroalimentación */}
        <div className="mt-6 pt-5 border-t border-black/[0.08] dark:border-white/10">
          <Campo label="Retroalimentación para el estudiante">
            <Textarea
              value={comentario}
              onChange={e => setComentario(e.target.value)}
              placeholder="Observaciones generales, fortalezas, puntos a mejorar…"
              rows={3}
            />
          </Campo>
        </div>

        {/* Barra de acción */}
        <div className="sticky bottom-0 bg-sidebar rounded-sm px-5 py-3.5 mt-5 flex justify-between items-center gap-4 flex-wrap shadow-md">
          <div>
            <span className="font-display text-2xl font-bold text-gold-dim">
              {pts}
            </span>
            <span className="text-white/45 text-xs ml-1">
              / {max} pts{!completo ? ' · faltan criterios' : ''}
            </span>
          </div>
          <Button onClick={handleGuardar} disabled={guardando || exito}>
            {guardando ? (
              <>
                <Spinner className="w-4 h-4" /> Guardando…
              </>
            ) : (
              <>
                <SaveIcon className="w-4 h-4" /> Guardar calificación
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
