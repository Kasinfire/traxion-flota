// POST /api/evaluaciones: captura con botones o datos estructurados (RNF-07, reglas 5.5).
import { Router } from 'express';
import * as c from '../controllers/evaluaciones.controller.js';
import { requierePerfil } from '../middlewares/auth.js';
import { manejar } from '../utils/errores.js';

export const evaluacionesRoutes = Router();
evaluacionesRoutes.post('/', requierePerfil('operador', 'coordinacion'), manejar(c.crear));
