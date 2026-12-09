// GET /api/unidades (ya ordenado, reglas 10.1; acepta ?estado=programada) y GET /api/unidades/:id.
// Pendientes: PATCH /:id, POST /:id/reasignar, PATCH /:id/estado, POST /:id/servicio.
import { Router } from 'express';
import * as c from '../controllers/unidades.controller.js';
import { requierePerfil } from '../middlewares/auth.js';
import { manejar } from '../utils/errores.js';

export const unidadesRoutes = Router();
unidadesRoutes.get('/', requierePerfil('coordinacion', 'taller'), manejar(c.listar));
unidadesRoutes.get(
  '/:id',
  requierePerfil('coordinacion', 'taller', 'operador'),
  manejar(c.obtener),
);
