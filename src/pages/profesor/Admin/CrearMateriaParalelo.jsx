import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext.jsx'
import StepParalelo from './StepParalelo.jsx'
import StepEstudiantes from './StepEstudiantes.jsx'
import StepGrupos from './StepGrupos.jsx'
import IndicadorPasos from '../../../components/shared/IndicadorPasos.jsx'

const PASOS = [
  { nombre: 'Paralelo', detalle: 'Materia, periodo y código' },
  { nombre: 'Estudiantes', detalle: 'Importar desde Excel o CSV' },
  { nombre: 'Grupos', detalle: 'Integrantes, roles y temas' }
]
const CLAVE_PASO_ADMIN = 'sice-paso-admin'

export default function CrearMateriaParalelo() {
  const { perfil } = useAuth()
  const {
    contexto,
    paralelos: paralelosGlobales,
    hemisemestres: hemisemestresGlobales,
    hemisemestreActivo,
    recargarContexto
  } = useOutletContext()

  const [pasoActual, setPasoActual] = useState(() => {
    const guardado = Number(
      localStorage.getItem(`${CLAVE_PASO_ADMIN}-${perfil?.id ?? ''}`)
    )
    return Number.isInteger(guardado) &&
      guardado >= 0 &&
      guardado < PASOS.length
      ? guardado
      : 0
  })
  const [paraleloId, setParaleloId] = useState(contexto?.paraleloId ?? null)
  const [paralelos, setParalelos] = useState(paralelosGlobales ?? [])
  const [hemisemestres, setHemisemestres] = useState(
    hemisemestresGlobales ?? []
  )

  useEffect(() => {
    setParaleloId(contexto?.paraleloId ?? null)
    setParalelos(paralelosGlobales ?? [])
    setHemisemestres(hemisemestresGlobales ?? [])
  }, [contexto?.paraleloId, paralelosGlobales, hemisemestresGlobales])

  function guardarPaso(indice) {
    setPasoActual(indice)
    localStorage.setItem(
      `${CLAVE_PASO_ADMIN}-${perfil?.id ?? ''}`,
      String(indice)
    )
  }

  function actualizarParalelo(datos) {
    setParaleloId(datos.paraleloId)
    setHemisemestres(datos.hemisemestres)
    recargarContexto(false)
  }

  function avanzar(datos) {
    if (pasoActual === 0) {
      actualizarParalelo(datos)
    }
    guardarPaso(Math.min(pasoActual + 1, PASOS.length - 1))
  }

  function irAlPaso(indice) {
    if (indice > 0 && !paraleloId) return
    guardarPaso(indice)
  }

  function retroceder() {
    guardarPaso(Math.max(pasoActual - 1, 0))
  }

  const paraleloActual = paralelos.find(
    p => (p.id ?? p.paraleloId) === paraleloId
  )

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h2 className="text-[1.75rem]">Preparar el paralelo</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Crea o elige la materia-paralelo, importa a sus estudiantes, arma
          los grupos y asigna los roles.
        </p>
      </div>

      <IndicadorPasos
        pasos={PASOS}
        pasoActual={pasoActual}
        puedeNavegar={indice => indice === 0 || Boolean(paraleloId)}
        onSeleccionar={irAlPaso}
      />

      {pasoActual > 0 && paraleloActual && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-sm border-l-[3px] border-gold bg-gold-soft/50 px-4 py-2.5 dark:bg-blue-500/10">
          <p className="text-sm text-ink-mid">
            Configurando{' '}
            <strong className="font-semibold text-ink">
              {paraleloActual.etiqueta ??
                `${paraleloActual.materiaNombre}, paralelo ${paraleloActual.codigo}`}
            </strong>
            {!paraleloActual.etiqueta && paraleloActual.periodoNombre && (
              <span className="text-ink-soft">
                {' '}
                ({paraleloActual.periodoNombre})
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => irAlPaso(0)}
            className="rounded-sm text-xs font-semibold text-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 dark:text-blue-300"
          >
            Cambiar paralelo
          </button>
        </div>
      )}

      {pasoActual === 0 && (
        <StepParalelo
          onAvanzar={avanzar}
          onParaleloSeleccionado={actualizarParalelo}
          onParalelosCargados={setParalelos}
          paraleloInicialId={paraleloId}
        />
      )}
      {pasoActual === 1 && (
        <StepEstudiantes
          paraleloId={paraleloId}
          onAvanzar={avanzar}
          onRetroceder={retroceder}
        />
      )}
      {pasoActual === 2 && (
        <StepGrupos
          paraleloId={paraleloId}
          paralelos={paralelos}
          hemisemestres={hemisemestres}
          hemisemestreActivo={hemisemestreActivo}
          onRetroceder={retroceder}
        />
      )}
    </div>
  )
}
