import { Routes, Route, Navigate } from 'react-router-dom';
import Inicio from './pages/Inicio.jsx';
import Flota from './pages/Flota.jsx';
import Unidad from './pages/Unidad.jsx';
import Reportar from './pages/Reportar.jsx';
import MisReportes from './pages/MisReportes.jsx';
import Taller from './pages/Taller.jsx';
import Reportes from './pages/Reportes.jsx';
import Perfil from './pages/Perfil.jsx';
import ConPerfil from './components/ConPerfil.jsx';

const coordinacion = (pagina) => <ConPerfil perfiles={['coordinacion']}>{pagina}</ConPerfil>;

// Cada ruta pide su perfil (RNF-11). El backend lo valida de nuevo en cada llamada.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/flota" element={coordinacion(<Flota />)} />
      <Route path="/unidades/:id" element={coordinacion(<Unidad />)} />
      <Route path="/reportes" element={coordinacion(<Reportes />)} />
      <Route path="/perfil" element={coordinacion(<Perfil />)} />
      <Route
        path="/mis-reportes"
        element={<ConPerfil perfiles={['operador']}><MisReportes /></ConPerfil>}
      />
      <Route path="/reportar/:unidadId" element={<Reportar />} />
      <Route path="/taller" element={<Taller />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
