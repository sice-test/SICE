import { Link } from 'react-router-dom'

const funciones = [
  {
    to: 'crear-materia-paralelo',
    titulo: 'Crear materia-paralelo',
    descripcion:
      'Configura el paralelo, importa estudiantes y organiza sus grupos.'
  },
  {
    to: 'finalizar-hemisemestre',
    titulo: 'Finalizar hemisemestre',
    descripcion:
      'Revisa y cierra las etapas pendientes del hemisemestre activo.'
  }
]

export default function InicioAdmin() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {funciones.map(funcion => (
        <Link
          key={funcion.to}
          to={funcion.to}
          className="rounded-DEFAULT border border-black/10 bg-white p-5 text-left shadow-card transition hover:border-gold/50 hover:shadow-md dark:border-white/10 dark:bg-slate-800"
        >
          <h2 className="text-lg font-semibold">{funcion.titulo}</h2>
          <p className="mt-2 text-sm text-ink-soft">{funcion.descripcion}</p>
        </Link>
      ))}
    </div>
  )
}
