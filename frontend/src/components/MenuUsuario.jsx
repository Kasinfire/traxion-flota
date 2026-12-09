import { Link } from 'react-router-dom';
import useSesion from '../hooks/useSesion.js';

const PERFIL = { coordinacion: 'Coordinación', taller: 'Taller', operador: 'Operador' };
const iniciales = (nombre = '') =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

// Menú de la derecha del encabezado: quién entró, su perfil y cerrar sesión.
export default function MenuUsuario() {
  const { sesion, salir } = useSesion();
  if (!sesion) return null;
  return (
    <details className="menu-usuario">
      <summary aria-label={`Menú de ${sesion.nombre}`}>
        <span className={`avatar avatar-${sesion.perfil}`} aria-hidden="true">
          {iniciales(sesion.nombre)}
        </span>
        <span className="menu-usuario-nombre">
          <span>{sesion.nombre}</span>
          <span className="texto-suave">
            {PERFIL[sesion.perfil]}
            {sesion.unidad ? `, ${sesion.unidad}` : ''}
          </span>
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="menu-usuario-lista">
        <p className="texto-suave">Número de empleado {sesion.numero}</p>
        {sesion.perfil === 'coordinacion' && <Link to="/perfil">Mi perfil</Link>}
        <button type="button" className="menu-salir" onClick={salir}>
          Cerrar sesión
        </button>
      </div>
    </details>
  );
}
