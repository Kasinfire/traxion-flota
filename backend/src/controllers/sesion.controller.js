// Coordina sesion.service. Nunca dice qué perfil tendría un número que no existe (REQUERIMIENTOS 3.6).
import * as sesion from '../services/sesion.service.js';

export const identificar = async (req, res) => res.json(await sesion.identificar(req.body?.numero));
export const iniciar = async (req, res) => res.json(await sesion.iniciarSesion(req.body ?? {}));
// Los tokens no se guardan en el servidor: cerrar sesión es borrar el token en el navegador.
export const cerrar = async (req, res) => res.status(204).end();
