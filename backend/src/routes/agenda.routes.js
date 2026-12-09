// GET /api/agenda?fecha=YYYY-MM-DD: bahías, horario y citas del día (hoy si no se manda fecha).
import { Router } from 'express';
import * as c from '../controllers/unidades.controller.js';
import { requierePerfil } from '../middlewares/auth.js';
import { manejar } from '../utils/errores.js';

export const agendaRoutes = Router();
agendaRoutes.get('/', requierePerfil('coordinacion', 'taller'), manejar(c.agendaDelDia));
