import Skeleton from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'
// Importación circular intencional: solo se usan al renderizar, y reutilizar
// los contenedores reales evita que los skeletons se desfasen de la UI.
import { Panel, Spinner, Tabla, FilaTabla, CeldaTabla } from './index.jsx'

// ============================================================
// Primitivas
// ============================================================
// Los textos se simulan con las mismas clases tipográficas que la UI (así
// ocupan su interlineado real) y los demás elementos con clases de Tailwind.

const rango = n => Array.from({ length: n }, (_, i) => i)

// Contenedores de página que no tienen componente propio en la UI
const TARJETA =
  'bg-white dark:bg-slate-800 border border-black/[0.11] dark:border-white/10 rounded-DEFAULT shadow-card'

// Colores para skeletons sobre fondos oscuros (barras de acción)
const SOBRE_OSCURO = {
  baseColor: '#2d394d',
  highlightColor: '#414c5e'
}

// Rectángulo cuyo tamaño se define con clases (w-*, h-*)
function Bloque({ className = '', radio = '6px', ...props }) {
  return (
    <Skeleton
      inline
      height="100%"
      borderRadius={radio}
      style={{ display: 'block' }}
      containerClassName={`block max-w-full flex-shrink-0 ${className}`}
      {...props}
    />
  )
}

// Alturas reales de Button: los íconos de MUI miden 24px y lo agrandan
function Boton({
  className = 'w-32',
  size = 'md',
  icono = false,
  borde = true,
  ...props
}) {
  const alturas = {
    sm: icono ? (borde ? 'h-[38px]' : 'h-9') : borde ? 'h-[30px]' : 'h-7',
    md: icono ? 'h-[46px]' : 'h-[42px]'
  }
  return <Bloque className={`${alturas[size]} ${className}`} {...props} />
}

function Etiqueta({ className = 'w-20' }) {
  return <Bloque className={`h-6 ${className}`} radio="9999px" />
}

// Línea de texto: la altura la determina el tamaño de letra de `className`
function Linea({ className = 'text-sm', ancho = '100%', ...props }) {
  return (
    <div className={className}>
      <Skeleton
        inline
        width={ancho}
        borderRadius="4px"
        style={{ maxWidth: '100%', verticalAlign: 'middle', top: '-1px' }}
        {...props}
      />
    </div>
  )
}

// Párrafo con un número de líneas por pantalla: [móvil, md, lg]
function Parrafo({ className = 'text-sm', lineas = [1, 1, 1], ancho }) {
  const [movil, md, lg] = lineas
  const anchos = ['100%', '92%', '97%', '88%']
  return (
    <div className={className}>
      {rango(Math.max(...lineas)).map(i => (
        <Linea
          key={i}
          ancho={ancho ?? anchos[i % anchos.length]}
          className={`${i < movil ? 'block' : 'hidden'} ${
            i < md ? 'md:block' : 'md:hidden'
          } ${i < lg ? 'lg:block' : 'lg:hidden'}`}
        />
      ))}
    </div>
  )
}

// Equivalente a <Campo> con un Input o Select
function CampoSkeleton({
  className = '',
  ancho = '8rem',
  altura = 'h-[42px]',
  pista = false
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Linea className="text-xs" ancho={ancho} />
      <Bloque className={`w-full ${altura}`} />
      {pista && <Linea className="text-xs" ancho="9rem" />}
    </div>
  )
}

// Equivalente a <VolverLink>
function VolverSkeleton() {
  return (
    <div className="h-6 mb-4 flex items-center">
      <Bloque className="w-[69px] h-4" radio="4px" />
    </div>
  )
}

// Equivalente a <CabeceraPagina>
function CabeceraSkeleton({
  className = 'mb-7',
  anchoEyebrow = '16rem',
  anchoTitulo = '18rem',
  lineasTitulo = [1, 1, 1],
  interlineado = 'leading-[1.2]',
  anchoDescripcion,
  lineas = [2, 1, 1],
  children
}) {
  return (
    <div className={className}>
      <Linea className="text-xs mb-1.5" ancho={anchoEyebrow} />
      <Parrafo
        className={`text-[1.75rem] ${interlineado}`}
        lineas={lineasTitulo}
        ancho={anchoTitulo}
      />
      {lineas && (
        <Parrafo
          className="text-sm mt-1"
          lineas={lineas}
          ancho={anchoDescripcion}
        />
      )}
      {children}
    </div>
  )
}

function StatsSkeleton({
  etiquetas,
  className = 'grid-cols-2 md:grid-cols-4 mb-6'
}) {
  return (
    <div className={`grid gap-3 ${className}`}>
      {etiquetas.map((lineas, i) => (
        <div
          key={i}
          className="bg-white dark:bg-slate-800 border border-blue-900/[0.09] dark:border-white/10 rounded-DEFAULT shadow-card px-4 py-3.5"
        >
          <Bloque className="w-10 h-[30px] mb-1.5" />
          <Parrafo className="text-xs" lineas={lineas} ancho="75%" />
        </div>
      ))}
    </div>
  )
}

// ---- Rúbricas ----
// Forma aproximada de cada rúbrica (ver schemas/seed_rubricas.sql): por
// criterio, líneas de la observación en [móvil, md, lg], nº de opciones y
// cuántas de ellas (las primeras) son largas y se parten bajo `lg`.
const RUBRICAS = {
  CALIF_EXPOSITOR: [
    [
      { obs: [8, 5, 3], opciones: 4 },
      { obs: [1, 1, 1], opciones: 4, largas: 2 }
    ],
    [
      { obs: [9, 7, 3], opciones: 4 },
      { obs: [2, 1, 1], opciones: 4 },
      { obs: [2, 1, 1], opciones: 3 }
    ]
  ],
  CALIF_EVALUADOR: [
    [
      { obs: [8, 5, 3], opciones: 4 },
      { obs: [3, 2, 1], opciones: 4, largas: 2 }
    ],
    [
      { obs: [9, 7, 3], opciones: 4 },
      { obs: [9, 7, 3], opciones: 4 }
    ]
  ],
  COEVAL_EXPOSITOR: [
    [
      { obs: [4, 3, 2], opciones: 3 },
      { obs: [5, 3, 2], opciones: 3 }
    ]
  ],
  COEVAL_EVALUADOR: [
    [
      { obs: [5, 4, 2], opciones: 3 },
      { obs: [7, 5, 3], opciones: 3 }
    ]
  ]
}

function tipoRubrica(prefijo, rol) {
  return `${prefijo}_${rol === 'evaluador' ? 'EVALUADOR' : 'EXPOSITOR'}`
}

// Equivalente a <RubricaForm>
function RubricaSkeleton({ tipo }) {
  return (
    <div>
      {RUBRICAS[tipo].map((criterios, c) => (
        <div key={c} className="mb-6 last:mb-0">
          <div className="flex justify-between items-center border-b-2 border-black/15 dark:border-white/20 pb-1.5 mb-4">
            <Linea className="text-base" ancho="9rem" />
            <Linea className="text-xs" ancho="2.5rem" />
          </div>
          {criterios.map(({ obs, opciones, largas = 0 }, i) => (
            <div
              key={i}
              className={`mb-4 pb-4 ${
                i < criterios.length - 1
                  ? 'border-b border-dashed border-black/10 dark:border-white/10'
                  : ''
              }`}
            >
              <Linea className="text-sm mb-1" ancho="16rem" />
              <Parrafo
                className="text-xs mb-2.5 leading-relaxed"
                lineas={obs}
              />
              <div className="flex flex-col gap-1.5">
                {rango(opciones).map(o => (
                  <div
                    key={o}
                    className="flex items-center gap-2.5 p-2.5 rounded-sm border border-black/10 dark:border-white/20 text-sm"
                  >
                    <Bloque className="w-3.5 h-3.5" radio="50%" />
                    <Parrafo
                      className="flex-1 min-w-0 leading-snug"
                      lineas={o < largas ? [2, 2, 1] : [1, 1, 1]}
                      ancho={
                        o < largas ? '22rem' : o % 2 ? '7rem' : '5rem'
                      }
                    />
                    <Bloque className="w-10 h-3" radio="4px" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// Barra inferior fija de los formularios de rúbrica
function BarraAccionSkeleton({ className = '', anchoBoton, children }) {
  return (
    <div
      className={`sticky bottom-0 bg-sidebar rounded-sm px-5 py-3.5 flex justify-between items-center gap-4 shadow-md ${className}`}
    >
      {children}
      <Boton icono className={anchoBoton} {...SOBRE_OSCURO} />
    </div>
  )
}

// ============================================================
// Profesor
// ============================================================

export function GruposSkeleton({ asignacionAutonoma = true }) {
  return (
    <div role="status" aria-label="Cargando grupos y temas">
      <CabeceraSkeleton anchoTitulo="14rem" lineas={[5, 3, 2]}>
        {asignacionAutonoma ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Etiqueta className="w-[129px]" />
            <Boton size="sm" className="w-36" />
          </div>
        ) : (
          <Parrafo className="mt-4 text-xs" lineas={[2, 1, 1]} />
        )}
      </CabeceraSkeleton>

      <StatsSkeleton
        etiquetas={[
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1],
          [1, 2, 1]
        ]}
      />

      {/* ControlCoevaluacion */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3.5 bg-surface rounded-DEFAULT border border-black/10 dark:border-white/10 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Bloque className="w-[167px] h-3" radio="4px" />
          <Etiqueta className="w-[121px]" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Boton size="sm" className="w-[114px]" />
          <Boton size="sm" icono className="w-[157px]" />
        </div>
      </div>

      {/* ControlAutoevaluacion */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3.5 bg-surface rounded-DEFAULT border border-black/10 dark:border-white/10">
        <Linea className="text-xs" ancho="174px" />
        <Boton size="sm" className="w-40" />
      </div>

      {/* GrupoCard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {rango(4).map(g => (
          <div key={g} className={`${TARJETA} p-5`}>
            <div className="flex items-start justify-between gap-2 mb-2">
              <Linea className="text-[11px]" ancho="40px" />
              <Bloque className="w-[181px] h-[26px]" radio="9999px" />
            </div>
            <Parrafo
              className="text-base leading-snug mb-4"
              lineas={[1, 2, 1]}
              ancho="75%"
            />
            <div className="flex flex-col gap-2">
              {rango(4).map(m => (
                <div
                  key={m}
                  className="flex flex-col gap-2 bg-surface rounded-sm px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center"
                >
                  <div className="min-w-0 w-full sm:flex-1 sm:min-w-[180px]">
                    <Linea className="text-sm leading-snug" ancho="10rem" />
                    <Linea className="text-xs mt-0.5" ancho="4.5rem" />
                  </div>
                  <Etiqueta className="w-[78px]" />
                  <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                    <Boton
                      size="sm"
                      icono
                      borde={false}
                      className="w-[136px]"
                    />
                    <Boton size="sm" borde={false} className="w-[92px]" />
                    <Boton size="sm" className="w-[74px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PendientesSkeleton({ filas = 8 }) {
  return (
    <div role="status" aria-label="Cargando pendientes">
      <CabeceraSkeleton
        anchoTitulo="10rem"
        anchoDescripcion="12rem"
        lineas={[1, 1, 1]}
      />
      <Tabla headers={['Grupo', 'Estudiante', 'Rol', '']}>
        {rango(filas).map(i => (
          <FilaTabla key={i} hover={false}>
            <CeldaTabla>
              <Linea ancho="3.5rem" />
            </CeldaTabla>
            <CeldaTabla className="w-1/2">
              <Parrafo
                className="text-sm max-w-[11rem]"
                lineas={[3, 1, 1]}
              />
            </CeldaTabla>
            <CeldaTabla>
              <Linea ancho="4rem" />
            </CeldaTabla>
            <CeldaTabla>
              <Boton size="sm" className="w-[74px]" />
            </CeldaTabla>
          </FilaTabla>
        ))}
      </Tabla>
    </div>
  )
}

export function CalificarSkeleton({ rol }) {
  return (
    <div role="status" aria-label="Cargando rúbrica de calificación">
      <VolverSkeleton />
      <CabeceraSkeleton
        className="mb-6"
        interlineado="leading-tight"
        anchoDescripcion="18rem"
        lineas={[1, 1, 1]}
      />
      <div className={`${TARJETA} p-5 md:p-6`}>
        <RubricaSkeleton tipo={tipoRubrica('CALIF', rol)} />
        <div className="mt-6 pt-5 border-t border-black/[0.08] dark:border-white/10">
          <CampoSkeleton ancho="13rem" altura="h-[90px]" />
        </div>
        <BarraAccionSkeleton
          className="mt-5 flex-wrap"
          anchoBoton="w-[190px]"
        >
          <Bloque className="w-[149px] h-8" {...SOBRE_OSCURO} />
        </BarraAccionSkeleton>
      </div>
    </div>
  )
}

// Detalle de autoevaluación que consulta el profesor (solo lectura)
export function AutoevaluacionSkeleton({ rol }) {
  return (
    <div role="status" aria-label="Cargando autoevaluación">
      <VolverSkeleton />
      <CabeceraSkeleton
        className="mb-6"
        anchoDescripcion="11rem"
        lineas={[1, 1, 1]}
      />
      {['CALIF', 'COEVAL'].map(prefijo => (
        <div
          key={prefijo}
          className="bg-white dark:bg-slate-800 rounded-DEFAULT shadow-card p-5 md:p-6 mb-4"
        >
          <RubricaSkeleton tipo={tipoRubrica(prefijo, rol)} />
        </div>
      ))}
    </div>
  )
}

export function CoevaluacionesSkeleton({ filas = 8 }) {
  return (
    <div role="status" aria-label="Cargando seguimiento de coevaluaciones">
      <CabeceraSkeleton
        anchoTitulo="24rem"
        lineasTitulo={[2, 1, 1]}
        lineas={[2, 2, 1]}
      />
      <StatsSkeleton
        className="grid-cols-2 md:grid-cols-3 mb-6"
        etiquetas={[
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1]
        ]}
      />
      <Tabla headers={['Estudiante', 'Grupo', 'Estado', '']}>
        {rango(filas).flatMap(i => [
          <FilaTabla key={i} hover={false}>
            <CeldaTabla className="w-1/2">
              <Parrafo
                className="text-sm max-w-[11rem]"
                lineas={[3, 2, 1]}
              />
            </CeldaTabla>
            <CeldaTabla>
              <Linea ancho="3.5rem" />
            </CeldaTabla>
            <CeldaTabla>
              <Etiqueta className="w-[68px]" />
            </CeldaTabla>
            <CeldaTabla className="text-right">
              <div className="h-8 flex items-center justify-end">
                <Bloque className="w-5 h-5" radio="4px" />
              </div>
            </CeldaTabla>
          </FilaTabla>,
          // Fila de detalle contraída, igual que en la página
          <FilaTabla
            key={`${i}-detalle`}
            hover={false}
            className="opacity-0 !border-0"
            aria-hidden
          >
            <CeldaTabla colSpan={4} className="p-0" />
          </FilaTabla>
        ])}
      </Tabla>
    </div>
  )
}

export function EstudiantesSkeleton() {
  return (
    <div role="status" aria-label="Cargando directorio de estudiantes">
      <CabeceraSkeleton
        anchoEyebrow="6rem"
        anchoTitulo="22rem"
        lineasTitulo={[2, 1, 1]}
        lineas={[2, 1, 1]}
      />
      <Panel>
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <CampoSkeleton className="flex-1 w-full" ancho="11rem" />
          <Boton icono className="w-[108px]" />
        </div>
      </Panel>
      <Panel className="p-0 overflow-hidden">
        <div className="px-5 md:px-6 py-4 border-b border-black/[0.07] flex items-center justify-between">
          <Linea className="text-[1.35rem] leading-[1.2]" ancho="120px" />
          <Linea className="text-xs" ancho="76px" />
        </div>
        {/* La página carga la lista con un spinner: se muestra el mismo */}
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-soft">
          <Spinner className="w-4 h-4" /> Cargando estudiantes…
        </div>
      </Panel>
    </div>
  )
}

export function ReportesSkeleton() {
  return (
    <div role="status" aria-label="Cargando reportes">
      <CabeceraSkeleton anchoTitulo="20rem" lineas={[2, 1, 1]} />
      <Panel>
        <div className="flex flex-col gap-5">
          <div>
            <Linea className="text-lg" ancho="12rem" />
            <Parrafo className="text-sm mt-1" lineas={[5, 4, 2]} />
          </div>
          <CampoSkeleton
            className="max-w-md"
            ancho="6rem"
            altura="h-[43px]"
          />
          <div className="flex flex-col sm:flex-row gap-2 sm:self-start">
            <Boton icono className="w-full sm:w-[165px]" />
            <Boton icono className="w-full sm:w-[216px]" />
          </div>
        </div>
      </Panel>
      {/* Aviso */}
      <div className="border border-black/10 dark:border-white/10 bg-surface flex items-center gap-3 rounded-sm px-4 py-3 text-sm leading-relaxed mb-4">
        <Bloque className="w-6 h-6" radio="4px" />
        <Parrafo className="flex-1 min-w-0" lineas={[3, 2, 1]} />
      </div>
    </div>
  )
}

// ---- Administración ----

export function AdminInicioSkeleton() {
  return (
    <div role="status" aria-label="Cargando administración">
      <CabeceraSkeleton
        anchoEyebrow="6rem"
        anchoTitulo="13rem"
        anchoDescripcion="16rem"
        lineas={[1, 1, 1]}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rango(2).map(i => (
          <div
            key={i}
            className="rounded-DEFAULT border border-black/10 bg-white p-5 shadow-card dark:border-white/10 dark:bg-slate-800"
          >
            <Linea className="text-lg" ancho="12rem" />
            <Parrafo className="mt-2 text-sm" lineas={[2, 3, 1]} />
          </div>
        ))}
      </div>
    </div>
  )
}

// Las funciones de administración cargan con este mismo spinner; se repite
// aquí para que no haya un salto al pasar del Shell a la página.
function CargandoAdmin() {
  return (
    <div className="flex items-center justify-center gap-2 h-64 text-sm text-ink-soft">
      <Spinner className="w-4 h-4" /> Cargando…
    </div>
  )
}

// Equivalente al contenido de StepParalelo
export function AdminParaleloSkeleton() {
  return (
    <Panel>
      <Linea className="text-[1.05rem] leading-[1.2] mb-5" ancho="18rem" />
      <div className="flex flex-col gap-5">
        <div className="flex items-end gap-2">
          <CampoSkeleton className="flex-1" altura="h-[43px]" />
          <Boton size="sm" icono className="w-[108px]" />
        </div>
        <div className="h-6 flex items-center">
          <Bloque className="w-[190px] h-3" radio="4px" />
        </div>
        <div className="flex justify-end">
          <Boton icono className="w-[127px]" />
        </div>
      </div>
    </Panel>
  )
}

// Equivalente al contenido de StepGrupos
export function AdminGruposSkeleton() {
  return (
    <div
      className="flex flex-col gap-4"
      role="status"
      aria-label="Cargando grupos"
    >
      <Panel>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <CampoSkeleton className="flex-1" altura="h-[43px]" />
          <Boton
            size="sm"
            icono
            className="w-[117px] self-start sm:self-end"
          />
        </div>
      </Panel>
      <div>
        <div className="-mx-5 px-5 py-3 mb-3 border-b border-black/[0.08] dark:border-white/10 sm:-mx-10 sm:px-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Linea className="text-[1.05rem] leading-[1.2]" ancho="13rem" />
            <Linea className="text-sm" ancho="7.5rem" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {rango(4).map(g => (
            <div key={g} className={`${TARJETA} p-4`}>
              <Linea className="text-xs mb-3" ancho="3.5rem" />
              {/* Contenedor de acciones, vacío fuera del modo edición */}
              <div className="flex flex-col gap-1.5">
                {rango(4).map(m => (
                  <div
                    key={m}
                    className="flex flex-wrap items-center gap-2 bg-surface rounded-sm px-3 py-2"
                  >
                    <Linea
                      className="w-full min-w-0 text-sm sm:w-auto sm:flex-1 sm:min-w-[140px]"
                      ancho="10rem"
                    />
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      <Etiqueta className="w-[75px]" />
                      {m === 0 && <Etiqueta className="w-[49px]" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function AdminCrearSkeleton() {
  return (
    <div role="status" aria-label="Cargando administración">
      <VolverSkeleton />
      <div className="mb-7">
        <Linea className="text-xs mb-1.5" ancho="10rem" />
        <Linea className="text-[1.35rem] leading-[1.2]" ancho="14rem" />
        <Linea className="text-sm mt-1" ancho="20rem" />
      </div>
      {/* IndicadorPasos */}
      <div className="flex flex-wrap items-center gap-y-2 mb-8">
        {['w-[53px]', 'w-[79px]', 'w-12'].map((ancho, i) => (
          <div key={ancho} className="flex items-center">
            <Bloque className="w-7 h-7" radio="50%" />
            <Bloque className={`ml-2 h-3.5 ${ancho}`} radio="4px" />
            {i < 2 && (
              <div className="mx-2 md:mx-4 h-px w-6 md:w-16 bg-black/15 dark:bg-white/20" />
            )}
          </div>
        ))}
      </div>
      <CargandoAdmin />
    </div>
  )
}

export function AdminFinalizarSkeleton() {
  return (
    <div role="status" aria-label="Cargando estado del hemisemestre">
      <VolverSkeleton />
      <CargandoAdmin />
    </div>
  )
}

// ============================================================
// Estudiante
// ============================================================

export function MiGrupoSkeleton({
  conAsignacion = true,
  abierta = true,
  conAplicarAmbos = true
}) {
  return (
    <div role="status" aria-label="Cargando asignación de grupos">
      <CabeceraSkeleton
        lineas={abierta ? [4, 3, 2] : [1, 1, 1]}
        anchoDescripcion={abierta ? undefined : '24rem'}
      />

      {conAsignacion && (
        <Panel>
          <Linea className="text-xs" ancho="9rem" />
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Linea className="text-base" ancho="58px" />
            <Etiqueta className="w-[75px]" />
          </div>
        </Panel>
      )}

      {conAplicarAmbos && (
        <div className="flex items-center gap-2 mb-4">
          <Bloque className="w-4 h-4" radio="3px" />
          <Linea className="text-sm" ancho="250px" />
        </div>
      )}

      {/* TarjetaAsignacionGrupo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {rango(4).map(g => (
          <Panel key={g} className="flex flex-col h-full">
            <Linea className="text-[11px] mb-1" ancho="40px" />
            <Parrafo
              className="text-base leading-snug mb-3"
              lineas={[1, 2, 1]}
              ancho="75%"
            />
            <div className="flex flex-col gap-1.5 mb-4">
              {rango(4).map(m => (
                <div
                  key={m}
                  className="flex flex-wrap items-center gap-2 bg-surface rounded-sm px-3 py-2"
                >
                  <Linea
                    className="flex-1 min-w-[140px] text-sm"
                    ancho="10rem"
                  />
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <Etiqueta className="w-[75px]" />
                    {m === 0 && <Etiqueta className="w-[49px]" />}
                  </div>
                </div>
              ))}
            </div>
            {abierta && (
              <div className="border-t border-black/10 pt-3 mt-auto">
                <div className="flex flex-wrap items-center gap-4">
                  <Bloque className="w-[101px] h-[41px]" />
                  <Linea className="text-xs" ancho="62px" />
                  <Boton size="sm" className="w-[147px]" />
                </div>
              </div>
            )}
          </Panel>
        ))}
      </div>
    </div>
  )
}

export function CoevaluarSkeleton() {
  return (
    <div role="status" aria-label="Cargando coevaluación">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
        <CabeceraSkeleton
          className="w-[618px] max-w-full"
          anchoEyebrow="9rem"
          anchoTitulo="20rem"
          lineas={[2, 2, 1]}
        />
        <Boton size="sm" icono className="w-[117px]" />
      </div>

      <StatsSkeleton
        className="grid-cols-1 sm:grid-cols-3 mb-7"
        etiquetas={[
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1]
        ]}
      />

      {/* TarjetaCoevaluacion */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {rango(4).map(g => (
          <div key={g} className={`${TARJETA} p-5 flex flex-col h-full`}>
            <Linea className="text-[11px] mb-1" ancho="40px" />
            <Parrafo
              className="text-base leading-snug mb-3"
              lineas={[1, 2, 1]}
              ancho="75%"
            />
            <Parrafo className="text-xs mb-1" lineas={[2, 4, 2]} />
            <div className="mt-auto pt-3">
              <div className="pt-3 border-t border-black/5 dark:border-white/5 flex flex-col gap-1.5">
                <Bloque className="w-[122px] h-8" radio="9999px" />
                <Parrafo className="text-[11px]" lineas={[2, 2, 1]} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// `roles`: rol de cada integrante por evaluar
export function CoevaluarFormSkeleton({
  roles = ['expositor', 'expositor', 'evaluador']
}) {
  return (
    <div role="status" aria-label="Cargando formulario de coevaluación">
      <VolverSkeleton />
      <CabeceraSkeleton
        className="mb-6"
        anchoTitulo="26rem"
        interlineado="leading-tight"
        lineasTitulo={[2, 1, 1]}
        lineas={null}
      />
      {roles.map((rol, i) => (
        <div key={i} className={`${TARJETA} p-5 md:p-6 mb-4`}>
          <Linea className="text-base mb-4" ancho="12rem" />
          <RubricaSkeleton tipo={tipoRubrica('COEVAL', rol)} />
        </div>
      ))}
      <BarraAccionSkeleton className="flex-wrap" anchoBoton="w-[194px]">
        <Bloque
          className="w-[144px] h-3"
          radio="4px"
          {...SOBRE_OSCURO}
        />
      </BarraAccionSkeleton>
    </div>
  )
}

export function AutoevaluarSkeleton({ rol }) {
  return (
    <div role="status" aria-label="Cargando autoevaluación">
      <CabeceraSkeleton
        anchoEyebrow="9rem"
        anchoTitulo="16rem"
        lineas={[3, 2, 1]}
      />
      {['CALIF', 'COEVAL'].map(prefijo => (
        <div
          key={prefijo}
          className="bg-white dark:bg-slate-800 rounded-DEFAULT shadow-card p-5 md:p-6 mb-4"
        >
          <RubricaSkeleton tipo={tipoRubrica(prefijo, rol)} />
        </div>
      ))}
      <BarraAccionSkeleton anchoBoton="w-[216px]">
        <Bloque className="w-[82px] h-3" radio="4px" {...SOBRE_OSCURO} />
      </BarraAccionSkeleton>
    </div>
  )
}

export function NotasSkeleton({ cantidad = 2 }) {
  return (
    <div role="status" aria-label="Cargando notas">
      <CabeceraSkeleton
        anchoEyebrow="4rem"
        anchoDescripcion="12rem"
        lineas={[1, 1, 1]}
      />
      {rango(cantidad).map(i => (
        <Panel key={i}>
          <Linea
            className="text-[1.05rem] leading-[1.2] mb-4"
            ancho="11rem"
          />
          <div className="flex justify-between gap-3 text-sm py-2.5 border-b border-black/[0.07]">
            <Linea ancho="12.5rem" />
            <Linea ancho="59px" />
          </div>
          {/* Retroalimentación */}
          <div className="my-3 px-4 py-3 bg-surface rounded-sm border-l-[3px] border-black/10 dark:border-white/15">
            <Linea className="text-xs mb-1" ancho="11rem" />
            <Parrafo
              className="text-sm leading-relaxed"
              lineas={[2, 1, 1]}
              ancho="20rem"
            />
          </div>
          {/* Rúbrica contraída */}
          <div className="my-3 border border-black/10 dark:border-white/10 rounded-DEFAULT">
            <div className="flex items-center gap-3 px-3 py-3 md:px-4 bg-surface">
              <Bloque className="w-6 h-6" radio="4px" />
              <Linea className="flex-1 min-w-0 text-sm" ancho="13rem" />
              <Bloque className="w-6 md:w-[90px] h-4" radio="4px" />
            </div>
          </div>
          <div className="flex justify-between gap-3 text-sm py-2.5 border-b border-black/[0.07]">
            <Linea ancho="13rem" />
            <Linea ancho="59px" />
          </div>
          <div className="mt-3 pt-3 flex justify-between items-end">
            <Linea className="text-sm" ancho="130px" />
            <Linea className="text-2xl" ancho="61px" />
          </div>
        </Panel>
      ))}
    </div>
  )
}

// ============================================================
// Páginas comunes
// ============================================================

export function CuentaSkeleton() {
  return (
    <div className="max-w-xl" role="status" aria-label="Cargando cuenta">
      <CabeceraSkeleton
        anchoEyebrow="4rem"
        anchoTitulo="10rem"
        lineas={[2, 1, 1]}
      />
      <Panel>
        <div className="flex items-center gap-2 mb-5">
          <Bloque className="w-6 h-6" radio="4px" />
          <Linea className="text-lg" ancho="169px" />
        </div>
        <div className="flex flex-col gap-4">
          <CampoSkeleton ancho="7rem" />
          <CampoSkeleton ancho="7rem" pista />
          <CampoSkeleton ancho="10rem" />
          <div className="flex justify-end pt-2">
            <Boton className="w-[173px]" />
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function AcercaDeSkeleton() {
  return (
    <div
      className="max-w-4xl"
      role="status"
      aria-label="Cargando información del sistema"
    >
      <CabeceraSkeleton
        anchoEyebrow="9rem"
        anchoTitulo="13rem"
        lineas={[1, 1, 1]}
        anchoDescripcion="24rem"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rango(2).map(i => (
          <Panel key={i}>
            <Parrafo className="text-lg mb-3" lineas={[1, 2, 1]} ancho="12rem" />
            <Parrafo
              className="text-sm leading-relaxed"
              lineas={[3, 6, 3]}
            />
          </Panel>
        ))}
      </div>
      <Panel>
        <Linea className="text-lg mb-4" ancho="8rem" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {rango(3).map(i => (
            <div
              key={i}
              className="border border-blue-900/[0.09] rounded-sm p-4 bg-surface"
            >
              <Bloque className="w-6 h-6 mb-3" radio="4px" />
              <Parrafo className="text-sm" lineas={[1, 2, 1]} ancho="80%" />
              <Parrafo
                className="text-xs leading-relaxed mt-1"
                lineas={[1, 4, 2]}
              />
              <Parrafo className="text-xs mt-3" lineas={[1, 2, 1]} ancho="85%" />
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Panel>
          <Linea className="text-lg mb-3" ancho="7rem" />
          <div className="grid grid-cols-2 gap-2">
            {rango(6).map(i => (
              <div
                key={i}
                className="text-sm bg-surface border border-blue-900/[0.09] rounded-sm px-3 py-2"
              >
                <Linea ancho="75%" />
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <Linea className="text-lg mb-3" ancho="5rem" />
          <Linea className="text-sm mb-1" ancho="6rem" />
          <Parrafo className="text-sm leading-relaxed" lineas={[3, 6, 3]} />
        </Panel>
      </div>
      <div className="text-xs py-3 flex justify-center">
        <Bloque className="w-40 h-4" radio="4px" />
      </div>
    </div>
  )
}

/**
 * Verificación de sesión (antes de saber si va al login o al panel)
 */
export function AuthSkeleton() {
  return (
    <div
      className="bg-white dark:bg-slate-800 border border-blue-900/[0.09] dark:border-white/10 rounded-DEFAULT shadow-card p-6 md:p-8 space-y-4 text-center max-w-md mx-auto"
      role="status"
      aria-label="Verificando sesión"
    >
      <div className="flex justify-center mb-1">
        <Skeleton circle width="3.25rem" height="3.25rem" />
      </div>
      <Skeleton width="12rem" height="1.5rem" className="mx-auto" />
      <Skeleton
        width="16rem"
        height="0.875rem"
        borderRadius="4px"
        className="mx-auto"
      />
      <div className="pt-3 flex justify-center">
        <Skeleton width="7rem" height="1.75rem" borderRadius="9999px" />
      </div>
    </div>
  )
}

/**
 * Skeleton genérico, para rutas sin uno propio
 */
export function GeneralPageSkeleton() {
  return (
    <div role="status" aria-label="Cargando contenido">
      <CabeceraSkeleton />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rango(2).map(i => (
          <Panel key={i}>
            <Linea className="text-lg mb-3" ancho="40%" />
            <Parrafo className="text-sm" lineas={[3, 3, 3]} />
          </Panel>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// Selección de variante
// ============================================================

const VARIANTES = {
  grupos: GruposSkeleton,
  pendientes: PendientesSkeleton,
  calificar: CalificarSkeleton,
  autoevaluacion: AutoevaluacionSkeleton,
  coevaluaciones: CoevaluacionesSkeleton,
  estudiantes: EstudiantesSkeleton,
  reportes: ReportesSkeleton,
  admin: AdminInicioSkeleton,
  'admin-crear': AdminCrearSkeleton,
  'admin-paralelo': AdminParaleloSkeleton,
  'admin-grupos': AdminGruposSkeleton,
  'admin-finalizar': AdminFinalizarSkeleton,
  'mi-grupo': MiGrupoSkeleton,
  coevaluar: CoevaluarSkeleton,
  'coevaluar-form': CoevaluarFormSkeleton,
  autoevaluar: AutoevaluarSkeleton,
  notas: NotasSkeleton,
  cuenta: CuentaSkeleton,
  'acerca-de': AcercaDeSkeleton,
  auth: AuthSkeleton,
  page: GeneralPageSkeleton
}

export function LoadingSkeleton({ variant = 'page', ...props }) {
  const Variante = VARIANTES[variant] ?? GeneralPageSkeleton
  return <Variante {...props} />
}

// Rutas del Shell → variante. Las más específicas van primero.
const RUTAS = [
  ['/profesor/calificar/', 'calificar'],
  ['/profesor/autoevaluacion/', 'autoevaluacion'],
  ['/profesor/pendientes', 'pendientes'],
  ['/profesor/estudiantes', 'estudiantes'],
  ['/profesor/reportes', 'reportes'],
  ['/profesor/coevaluaciones', 'coevaluaciones'],
  ['/profesor/admin/crear-materia-paralelo', 'admin-crear'],
  ['/profesor/admin/finalizar-hemisemestre', 'admin-finalizar'],
  ['/profesor/admin', 'admin'],
  ['/profesor', 'grupos'],
  ['/estudiante/coevaluar/', 'coevaluar-form'],
  ['/estudiante/coevaluar', 'coevaluar'],
  ['/estudiante/autoevaluar', 'autoevaluar'],
  ['/estudiante/notas', 'notas'],
  ['/estudiante', 'mi-grupo'],
  ['/cuenta', 'cuenta'],
  ['/acerca-de', 'acerca-de']
]

/**
 * Skeleton de la página a la que corresponde `location`. Lo usa el Shell
 * mientras carga el contexto, para no mostrar uno distinto al de la página.
 */
export function RutaSkeleton({ location, esStaff }) {
  const { pathname, state } = location
  // "/" y las rutas del otro rol terminan redirigiendo al inicio del rol.
  const esDeOtroRol = esStaff
    ? pathname.startsWith('/estudiante')
    : pathname.startsWith('/profesor')
  if (pathname === '/' || esDeOtroRol)
    return <LoadingSkeleton variant={esStaff ? 'grupos' : 'mi-grupo'} />

  const variante = RUTAS.find(([ruta]) => pathname.startsWith(ruta))?.[1]
  const props = {}
  if (state?.rolGrupo) props.rol = state.rolGrupo
  if (state?.miembros) props.roles = state.miembros.map(m => m.rolGrupo)
  return <LoadingSkeleton variant={variante} {...props} />
}
