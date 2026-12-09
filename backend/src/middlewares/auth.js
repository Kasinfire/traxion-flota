// Valida el token y el perfil (RNF-11). Sin token: 401. Con token de otro perfil: 403.
// Uso: router.get('/', requierePerfil('coordinacion', 'taller'), manejar(controlador))
import { env } from '../config/env.js';
import { leerToken } from '../services/sesion.service.js';
import { ErrorApp } from '../utils/errores.js';

const SESION_LOCAL = { numero: null, nombre: 'Prueba local', perfil: 'local', unidad: null };

export const requierePerfil =
  (...perfiles) =>
  (req, res, next) => {
    const token = req.get('Authorization')?.replace(/^Bearer\s+/i, '');
    const sesion = leerToken(token) ?? (env.sesionOpcional && !token ? SESION_LOCAL : null);
    if (!sesion)
      return next(
        new ErrorApp(401, 'Tu sesión terminó. Vuelve a entrar con tu número de empleado.'),
      );
    if (sesion !== SESION_LOCAL && perfiles.length && !perfiles.includes(sesion.perfil)) {
      return next(new ErrorApp(403, 'Tu perfil no tiene permiso para esta acción.'));
    }
    req.sesion = sesion;
    next();
  };

// Cuenta intentos por IP para que /identificar no sirva para adivinar números (REQUERIMIENTOS 2.3).
const intentos = new Map();
export function limitarIntentos(maximo = 10, ventanaMs = 60_000) {
  return (req, res, next) => {
    const ahora = Date.now();
    const registro = intentos.get(req.ip) ?? { cuenta: 0, desde: ahora };
    if (ahora - registro.desde > ventanaMs) Object.assign(registro, { cuenta: 0, desde: ahora });
    registro.cuenta += 1;
    intentos.set(req.ip, registro);
    if (registro.cuenta > maximo)
      return next(new ErrorApp(429, 'Demasiados intentos. Espera un minuto.'));
    next();
  };
}
