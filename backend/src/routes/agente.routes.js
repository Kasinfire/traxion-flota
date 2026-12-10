// POST /api/agente: un turno del chat (RF-05 a RF-10). Guía: docs/tareas/ivy.md.
import { Router } from 'express';
import * as c from '../controllers/agente.controller.js';
import { requierePerfil } from '../middlewares/auth.js';
import { manejar } from '../utils/errores.js';

export const agenteRoutes = Router();

agenteRoutes.post('/', requierePerfil('operador', 'coordinacion'), manejar(c.turno));
