// Coordina unidades.service. Sin lógica de riesgo aquí.
import * as unidades from '../services/unidades.service.js';
import { ErrorApp } from '../utils/errores.js';

export const listar = async (req, res) =>
  res.json(await unidades.listarFlota({ estado: req.query.estado }));

export const obtener = async (req, res) => {
  const id = req.params.id.toUpperCase();
  if (req.sesion.perfil === 'operador' && req.sesion.unidad !== id) {
    throw new ErrorApp(403, 'Solo puedes ver la unidad que manejas hoy.');
  }
  res.json(await unidades.obtenerDetalle(id));
};
