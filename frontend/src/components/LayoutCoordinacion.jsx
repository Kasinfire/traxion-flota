import { NavLink, useLocation } from 'react-router-dom';
import { Layout } from './base';
import MenuUsuario from './MenuUsuario.jsx';
import '../styles/coordinacion.css';

// Marco de todas las pantallas de coordinación: pestañas al centro y el menú de usuario.
export default function LayoutCoordinacion({ children }) {
  // El detalle de una unidad es parte de Flota.
  const enUnidad = useLocation().pathname.startsWith('/unidades/');
  return (
    <Layout
      className="coordinacion"
      usuario={<MenuUsuario />}
      navegacion={
        <div className="nav-pestanas-hueco">
          <ul className="nav-pestanas">
            <li>
              <NavLink
                to="/flota"
                className={({ isActive }) => (isActive || enUnidad ? 'active' : undefined)}
              >
                Flota
              </NavLink>
            </li>
            <li>
              <NavLink to="/reportes">Reportes</NavLink>
            </li>
          </ul>
        </div>
      }
    >
      {children}
    </Layout>
  );
}
