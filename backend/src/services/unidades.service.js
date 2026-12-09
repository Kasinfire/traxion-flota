// Flota y detalle de unidad. La evaluación sale del motor, aquí solo se junta.
import { datos } from '../data/index.js';
import { ErrorApp } from '../utils/errores.js';
import { evaluacionActual, evaluarFlota } from './evaluaciones.service.js';

export async function listarFlota({ estado } = {}) {
  const flota = evaluarFlota(await datos.listarUnidades(), await datos.catalogos());
  return estado ? flota.filter((u) => u.estado_mantenimiento === estado) : flota;
}

// Detalle para la vista de unidad y para la herramienta obtener_unidad del agente.
export async function obtenerDetalle(id) {
  const unidad = await datos.obtenerUnidad(id);
  if (!unidad) throw new ErrorApp(404, `No encontramos la unidad ${id}.`);
  const evaluacion = await evaluacionActual(unidad);
  const { codigos_falla, rutas } = await datos.catalogos();
  return { ...unidad, evaluacion, catalogos: { codigos_falla, rutas } };
}
