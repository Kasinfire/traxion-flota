import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

// Flota ordenada por prioridad. Si el servidor no responde, muestra /flota_respaldo.json y lo avisa
// (RNF-10): `respaldo` es true y la vista queda de solo lectura.
export default function useUnidades() {
  const [flota, setFlota] = useState(null);
  const [error, setError] = useState(null);
  const [respaldo, setRespaldo] = useState(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      setFlota(await api.unidades());
      setRespaldo(false);
    } catch (err) {
      // Sin sesión o sin permiso no es un problema de conexión: no hay respaldo que mostrar.
      if (err.status !== 0) return setError(err);
      try {
        const res = await fetch('/flota_respaldo.json');
        if (!res.ok) throw new Error();
        setFlota(await res.json());
        setRespaldo(true);
      } catch {
        setError(err);
      }
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return { flota, error, respaldo, recargar: cargar };
}
