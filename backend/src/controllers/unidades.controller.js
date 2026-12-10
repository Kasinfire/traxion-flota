// Coordina unidades.service y reasignacion.service. Sin lógica de riesgo aquí.
import * as agenda from '../services/agenda.service.js';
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

// Historial para la pantalla "Mis reportes" del operador. Solo de la unidad que maneja hoy.
export const reportes = async (req, res) => {
  const id = idDe(req);
  if (req.sesion.perfil === 'operador' && req.sesion.unidad !== id) {
    throw new ErrorApp(403, 'Solo puedes ver la unidad que manejas hoy.');
  }
  res.json(await unidades.historialOperador(id));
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

// Agenda del taller (reglas 13.4): programa la unidad en una bahía y una hora.
export const programar = async (req, res) => {
  const id = idDe(req);
  const unidad = await unidades.buscarUnidad(id);
  await agenda.programar(unidad, req.body ?? {}, req.sesion.numero);
  res.status(201).json(await unidades.obtenerDetalle(id));
};

// Reglas 13.3: coordinación libera la unidad o regresa el resultado al taller con un comentario.
export const liberar = async (req, res) => res.json(await unidades.liberar(idDe(req)));
export const regresar = async (req, res) =>
  res.json(await unidades.regresarAlTaller(idDe(req), req.body?.comentario));

export const agendaDelDia = async (req, res) =>
  res.json(await agenda.agendaDelDia(req.query.fecha || undefined));
