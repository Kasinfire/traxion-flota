// POST /api/evaluaciones: datos estructurados (captura con botones) → motor → guarda (RNF-07).
// Cuerpo: { unidad_id, reporte, canal, conversacion }. `reporte` tiene la forma de rules/riesgo.js.
// Pendiente (Ivy): si llega `respuestas` de la captura con botones, traducirlas con rules/botones.js.
import { evaluarReporte } from '../services/evaluaciones.service.js';
import { ErrorApp } from '../utils/errores.js';

export const crear = async (req, res) => {
  const { unidad_id, reporte = null, canal = 'botones', conversacion = [] } = req.body ?? {};
  const id = String(unidad_id ?? '').toUpperCase();
  if (!id) throw new ErrorApp(400, 'Falta la unidad.');
  if (req.sesion.perfil === 'operador' && req.sesion.unidad !== id) {
    throw new ErrorApp(403, 'Solo puedes reportar la unidad que manejas hoy.');
  }
  const resultado = await evaluarReporte({
    unidad_id: id,
    reporte,
    canal,
    conversacion,
    numero_empleado: req.sesion.numero,
  });
  res.status(201).json(resultado);
};
