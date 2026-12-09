// Identificación por número de empleado y tokens firmados (REQUERIMIENTOS 3.6, RNF-11).
// Los tokens llevan número, perfil y unidad, firmados con SESION_SECRETO. Duran un turno (12 h).
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { datos } from '../data/index.js';
import { ErrorApp } from '../utils/errores.js';

const NO_ENCONTRADO = 'No encontramos ese número. Revisa tu gafete o pregunta a tu coordinador.';
const DURACION_MS = 12 * 60 * 60 * 1000;

const firmar = (texto) => createHmac('sha256', env.sesionSecreto).update(texto).digest('base64url');

export function crearToken(sesion) {
  const cuerpo = Buffer.from(
    JSON.stringify({ ...sesion, vence: Date.now() + DURACION_MS }),
  ).toString('base64url');
  return `${cuerpo}.${firmar(cuerpo)}`;
}

export function leerToken(token = '') {
  const [cuerpo, firma] = token.split('.');
  if (!cuerpo || !firma) return null;
  const esperada = Buffer.from(firmar(cuerpo));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
  const sesion = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
  return sesion.vence > Date.now() ? sesion : null;
}

export async function identificar(numero) {
  const empleado = await datos.buscarEmpleado(String(numero ?? '').trim());
  if (!empleado) throw new ErrorApp(404, NO_ENCONTRADO);
  return { nombre: empleado.nombre, perfil: empleado.rol };
}

export async function iniciarSesion({ numero, contrasena, unidad }) {
  const empleado = await datos.buscarEmpleado(String(numero ?? '').trim());
  if (!empleado) throw new ErrorApp(404, NO_ENCONTRADO);

  if (empleado.rol === 'operador') {
    const unidadId = String(unidad ?? '')
      .trim()
      .toUpperCase();
    if (!unidadId || !(await datos.obtenerUnidad(unidadId))) {
      throw new ErrorApp(400, 'No encontramos esa unidad. Revisa el número pegado en la unidad.');
    }
    const sesion = {
      numero: empleado.numero_empleado,
      nombre: empleado.nombre,
      perfil: 'operador',
      unidad: unidadId,
    };
    return { ...sesion, token: crearToken(sesion) };
  }

  if (contrasena !== env.contrasenaDemo) throw new ErrorApp(401, 'La contraseña no es correcta.');
  const sesion = {
    numero: empleado.numero_empleado,
    nombre: empleado.nombre,
    perfil: empleado.rol,
    unidad: null,
  };
  return { ...sesion, token: crearToken(sesion) };
}
