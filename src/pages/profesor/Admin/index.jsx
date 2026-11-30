import {
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext
} from 'react-router-dom'
import VolverLink from '../../../components/shared/VolverLink.jsx'

export default function Admin() {
  const outletContext = useOutletContext()
  const location = useLocation()
  const navigate = useNavigate()
  const esInicio = location.pathname.replace(/\/$/, '') === '/profesor/admin'

  return (
    <div>
      {esInicio && (
        <div className="mb-7">
          <p className="text-xs font-semibold text-sice-green dark:text-emerald-300 mb-1.5">
            Gestión docente
          </p>
          <h1>Administración</h1>
          <p className="text-sm text-ink-soft mt-1">
            Selecciona una función de administración.
          </p>
        </div>
      )}
      {!esInicio && (
        <VolverLink
          onClick={() => navigate('/profesor/admin', { replace: true })}
        />
      )}
      <Outlet context={outletContext} />
    </div>
  )
}
