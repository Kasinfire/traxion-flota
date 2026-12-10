// GET /api/unidades (ya ordenado, reglas 10.1; acepta ?estado=programada,en_taller), detalle, datos,
// estado, reasignación, resultado del taller (RF-36), agenda, liberar y regresar al taller (reglas 13.3 y 13.4).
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
unidadesRoutes.get(
  '/:id/reportes',
  requierePerfil('coordinacion', 'taller', 'operador'),
  manejar(c.reportes),
);
unidadesRoutes.patch('/:id', requierePerfil('coordinacion'), manejar(c.actualizar));
unidadesRoutes.patch(
  '/:id/estado',
  requierePerfil('coordinacion', 'taller'),
  manejar(c.cambiarEstado),
);
unidadesRoutes.post('/:id/reasignar', requierePerfil('coordinacion'), manejar(c.reasignar));
unidadesRoutes.post('/:id/servicio', requierePerfil('taller'), manejar(c.servicio));
unidadesRoutes.post('/:id/agenda', requierePerfil('coordinacion'), manejar(c.programar));
unidadesRoutes.post('/:id/liberar', requierePerfil('coordinacion'), manejar(c.liberar));
unidadesRoutes.post('/:id/regresar', requierePerfil('coordinacion'), manejar(c.regresar));
