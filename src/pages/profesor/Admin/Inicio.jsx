import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import CheckIcon from '@mui/icons-material/Check'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import Skeleton from 'react-loading-skeleton'
import {
  obtenerEstadoAsignacion,
  obtenerEstadoAutoevaluacion,
  obtenerGruposConDetalle
} from '../../../lib/data.js'
import { obtenerEvaluacionHemisemestre } from '../../../lib/rubricas.js'

// Las funciones siguen el ciclo del hemisemestre: se prepara el paralelo,
// se ajustan las rúbricas antes de la primera nota y al final se cierra.
const PASOS = [
  {
    to: 'crear-materia-paralelo',
    titulo: 'Preparar el paralelo',
    descripcion: 'Crea la materia-paralelo, importa estudiantes, arma los grupos y asigna los roles'
  },
  {
    to: 'rubricas',
    titulo: 'Gestionar rúbricas',
    descripcion:
      'Ajusta criterios, puntajes y ponderaciones antes de la primera calificación.'
  },
  {
    to: 'finalizar-hemisemestre',
    titulo: 'Finalizar hemisemestre',
    descripcion:
      'Cierra la elección de grupo, la coevaluación y la autoevaluación.'
  }
]

const formatoFecha = fecha =>
  new Date(fecha).toLocaleDateString('es-EC', {
    day: 'numeric',
    month: 'long'
  })

async function cargarResumen(paraleloId, hemisemestreId) {
  const [grupos, asignacion, autoevaluacion, configuracion] =
    await Promise.allSettled([
      obtenerGruposConDetalle(paraleloId, hemisemestreId),
      obtenerEstadoAsignacion(paraleloId, hemisemestreId),
      obtenerEstadoAutoevaluacion(paraleloId, hemisemestreId),
      obtenerEvaluacionHemisemestre(hemisemestreId)
    ])
  const valor = r => (r.status === 'fulfilled' ? r.value : undefined)
  return {
    grupos: valor(grupos),
    asignacion: valor(asignacion),
    autoevaluacion: valor(autoevaluacion),
    configuracion: valor(configuracion)
  }
}

// Devuelve { texto, hecho } para cada paso, o null si no hay dato.
function estadosDePasos(resumen, contexto) {
  if (!contexto) {
    return [
      { texto: 'Todavía no hay un paralelo activo.', hecho: false },
      null,
      null
    ]
  }
  const { grupos, asignacion, autoevaluacion, configuracion } = resumen

  let paralelo = null
  if (grupos) {
    const estudiantes = grupos.reduce((t, g) => t + g.miembros.length, 0)
    paralelo =
      grupos.length === 0
        ? { texto: `${contexto.etiqueta}: aún sin grupos.`, hecho: false }
        : {
            texto: `${contexto.etiqueta}: ${grupos.length} grupos, ${estudiantes} estudiantes.`,
            hecho: true
          }
  }

  let rubricas = null
  if (configuracion) {
    rubricas = configuracion.aplicadaEn
      ? {
          texto: `Fijas desde el ${formatoFecha(configuracion.aplicadaEn)}, con la primera calificación.`,
          hecho: true
        }
      : {
          texto: 'Editables hasta que registres la primera calificación.',
          hecho: false
        }
  }

  let cierre = null
  if (grupos && asignacion !== undefined && autoevaluacion !== undefined) {
    const abiertas = [
      asignacion !== 'finalizada',
      grupos.some(g => g.coevaluacionHabilitada),
      Boolean(autoevaluacion)
    ].filter(Boolean).length
    cierre =
      abiertas === 0
        ? { texto: 'Todas las etapas están cerradas.', hecho: true }
        : {
            texto:
              abiertas === 1
                ? 'Queda 1 etapa abierta.'
                : `Quedan ${abiertas} etapas abiertas.`,
            hecho: false
          }
  }

  return [paralelo, rubricas, cierre]
}

export default function InicioAdmin() {
  const { contexto, hemisemestreActivo } = useOutletContext()
  const [resumen, setResumen] = useState(null)

  const paraleloId = contexto?.paraleloId
  const hemisemestreId = hemisemestreActivo?.id

  useEffect(() => {
    if (!paraleloId || !hemisemestreId) {
      setResumen({})
      return
    }
    let vigente = true
    setResumen(null)
    cargarResumen(paraleloId, hemisemestreId).then(datos => {
      if (vigente) setResumen(datos)
    })
    return () => {
      vigente = false
    }
  }, [paraleloId, hemisemestreId])

  const estados = resumen
    ? estadosDePasos(resumen, contexto)
    : PASOS.map(() => undefined)

  return (
    <ol className="relative max-w-3xl">
      {PASOS.map((paso, i) => {
        const estado = estados[i]
        const ultimo = i === PASOS.length - 1
        return (
          <li key={paso.to} className="relative pb-3 last:pb-0">
            {!ultimo && (
              <span
                aria-hidden="true"
                className="absolute left-[1.0625rem] top-11 bottom-0 w-px bg-black/[0.12] dark:bg-white/15"
              />
            )}
            <Link
              to={paso.to}
              className="group relative grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-start gap-x-4 rounded-DEFAULT p-1 pr-3 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 dark:hover:bg-white/[0.04]"
            >
              <span
                aria-hidden="true"
                className={`mt-2 flex h-9 w-9 items-center justify-center rounded-full border-2 font-display text-sm font-extrabold tabular-nums ${
                  estado?.hecho
                    ? 'border-sice-green bg-sice-green text-white'
                    : 'border-ink/25 bg-surface text-ink dark:border-white/25 dark:bg-[#0f1b2e] dark:text-slate-100'
                }`}
              >
                {estado?.hecho ? (
                  <CheckIcon style={{ width: '1.1rem', height: '1.1rem' }} />
                ) : (
                  i + 1
                )}
              </span>

              <span className="block py-2">
                <span className="block text-lg font-extrabold tracking-tight text-ink group-hover:text-gold dark:text-slate-100 dark:group-hover:text-blue-300">
                  {paso.titulo}
                </span>
                <span className="mt-0.5 block text-sm text-ink-mid">
                  {paso.descripcion}
                </span>
                <span
                  className={`mt-2 block text-xs font-semibold ${
                    estado?.hecho
                      ? 'text-sice-green dark:text-emerald-400'
                      : 'text-sice-amber dark:text-amber-300'
                  }`}
                >
                  {estado === undefined ? (
                    <Skeleton width="14rem" />
                  ) : (
                    estado?.texto
                  )}
                </span>
              </span>

              <ChevronRightIcon
                aria-hidden="true"
                className="mt-4 text-ink-soft transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
