// POST /api/agente: un turno del chat (RF-05 a RF-10). Cuerpo: { unidad_id, mensajes, datos_extraidos }.
// Responde con el formato de REQUERIMIENTOS 2.3. El último turno guarda el reporte en la base.
import { turnoAgente } from '../agent/agente.js';
import { ErrorApp } from '../utils/errores.js';

export const turno = async (req, res) => {
  const { unidad_id, mensajes } = req.body ?? {};
  const id = String(unidad_id ?? '').toUpperCase();
  if (!id) throw new ErrorApp(400, 'Falta la unidad.');
  if (!Array.isArray(mensajes)) throw new ErrorApp(400, 'Faltan los mensajes del chat.');
  if (req.sesion.perfil === 'operador' && req.sesion.unidad !== id) {
    throw new ErrorApp(403, 'Solo puedes reportar la unidad que manejas hoy.');
  }
  const limpios = mensajes
    .filter((m) => m && ['usuario', 'asistente'].includes(m.rol) && typeof m.texto === 'string')
    .map(({ rol, texto }) => ({ rol, texto: texto.slice(0, 1000) }));
  res.json(
    await turnoAgente({ unidad_id: id, mensajes: limpios, numero_empleado: req.sesion.numero }),
  );
};
