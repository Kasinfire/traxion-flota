// GET /api/unidades (ya ordenado, reglas 10.1; acepta ?estado=programada,en_taller), detalle, datos,
// estado, reasignación y resultado del taller (RF-36).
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
unidadesRoutes.patch('/:id', requierePerfil('coordinacion'), manejar(c.actualizar));
unidadesRoutes.patch(
  '/:id/estado',
  requierePerfil('coordinacion', 'taller'),
  manejar(c.cambiarEstado),
);
unidadesRoutes.post('/:id/reasignar', requierePerfil('coordinacion'), manejar(c.reasignar));
unidadesRoutes.post('/:id/servicio', requierePerfil('taller'), manejar(c.servicio));
