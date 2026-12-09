import { Routes, Route, Navigate } from 'react-router-dom';
import Inicio from './pages/Inicio.jsx';
import Flota from './pages/Flota.jsx';
import Unidad from './pages/Unidad.jsx';
import Reportar from './pages/Reportar.jsx';
import Taller from './pages/Taller.jsx';

// Pendiente: proteger cada ruta por perfil con useSesion.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/flota" element={<Flota />} />
      <Route path="/unidades/:id" element={<Unidad />} />
      <Route path="/reportar/:unidadId" element={<Reportar />} />
      <Route path="/taller" element={<Taller />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
