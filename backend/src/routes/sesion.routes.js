// POST /api/sesion/identificar, POST /api/sesion, DELETE /api/sesion (RF-31, REQUERIMIENTOS 2.3 y 3.6).
import { Router } from 'express';
import * as c from '../controllers/sesion.controller.js';
import { limitarIntentos } from '../middlewares/auth.js';
import { manejar } from '../utils/errores.js';

export const sesionRoutes = Router();
sesionRoutes.post('/identificar', limitarIntentos(), manejar(c.identificar));
sesionRoutes.post('/', limitarIntentos(), manejar(c.iniciar));
sesionRoutes.delete('/', manejar(c.cerrar));
