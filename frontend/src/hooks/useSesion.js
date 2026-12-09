import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, leerSesion } from '../services/api.js';

// Sesión actual: { numero, nombre, perfil, unidad } o null. `salir` cierra la sesión y vuelve a Inicio.
export default function useSesion() {
  const [sesion, setSesion] = useState(leerSesion);
  const navigate = useNavigate();
  const salir = useCallback(async () => {
    await api.cerrarSesion();
    setSesion(null);
    navigate('/', { replace: true });
  }, [navigate]);
  return { sesion, salir };
}
