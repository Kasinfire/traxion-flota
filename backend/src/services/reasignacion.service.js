// Aplica el cambio de ruta que eligió rules/reasignacion.js y confirmó coordinación (reglas 13.2).
// La candidata toma la ruta exigente. La roja queda pendiente y fuera de operación, no se manda a ciudad.
import { datos } from '../data/index.js';
import { ErrorApp } from '../utils/errores.js';
import { evaluacionActual } from './evaluaciones.service.js';
import { obtenerDetalle, reasignacionDe } from './unidades.service.js';

export async function reasignar(id, candidataId) {
  const roja = await datos.obtenerUnidad(id);
  if (!roja) throw new ErrorApp(404, `No encontramos la unidad ${id}.`);
  const opciones = await reasignacionDe(roja, await evaluacionActual(roja));
  if (!opciones.aplica) {
    throw new ErrorApp(400, 'Esta unidad no necesita reasignación o ya tiene quien cubra su ruta.');
  }
  const candidata = opciones.candidatas.find((c) => c.id === candidataId);
  if (!candidata) throw new ErrorApp(400, `${candidataId} no puede cubrir esta ruta.`);

  await datos.actualizarUnidad(candidata.id, { ruta_id: roja.ruta_id, cubre_ruta_de: roja.id });
  await datos.actualizarUnidad(roja.id, { estado_mantenimiento: 'pendiente' });
  return {
    unidad: await obtenerDetalle(id),
    ruta_pendiente: candidata.ruta_actual,
  };
}
