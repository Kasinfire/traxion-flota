import { Navigate } from 'react-router-dom';
import { leerSesion } from '../services/api.js';

// Protege una ruta por perfil (RNF-11). Sin sesión, o con otro perfil, regresa a Inicio.
// El backend valida de nuevo cada llamada: esto solo evita mostrar pantallas vacías.
export default function ConPerfil({ perfiles, children }) {
  const sesion = leerSesion();
  if (!sesion || !perfiles.includes(sesion.perfil)) return <Navigate to="/" replace />;
  return children;
}
