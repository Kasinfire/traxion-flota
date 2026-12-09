// Coordina unidades.service y reasignacion.service. Sin lógica de riesgo aquí.
import { reasignar as aplicarReasignacion } from '../services/reasignacion.service.js';
import { registrarServicio } from '../services/taller.service.js';
import * as unidades from '../services/unidades.service.js';
import { ErrorApp } from '../utils/errores.js';

const idDe = (req) => req.params.id.toUpperCase();

export const listar = async (req, res) =>
  res.json(await unidades.listarFlota({ estado: req.query.estado }));

export const obtener = async (req, res) => {
  const id = idDe(req);
  if (req.sesion.perfil === 'operador' && req.sesion.unidad !== id) {
    throw new ErrorApp(403, 'Solo puedes ver la unidad que manejas hoy.');
  }
  res.json(await unidades.obtenerDetalle(id));
};

export const actualizar = async (req, res) =>
  res.json(await unidades.actualizarDatos(idDe(req), req.body ?? {}));

export const cambiarEstado = async (req, res) =>
  res.json(await unidades.cambiarEstado(idDe(req), req.body?.estado));

export const reasignar = async (req, res) =>
  res.json(
    await aplicarReasignacion(idDe(req), String(req.body?.candidata_id ?? '').toUpperCase()),
  );

// RF-36: el técnico envía el resultado. Regresa el detalle con `servicio_actual`.
export const servicio = async (req, res) => {
  const id = idDe(req);
  await registrarServicio(id, req.body ?? {}, req.sesion.numero);
  res.status(201).json(await unidades.obtenerDetalle(id));
};
