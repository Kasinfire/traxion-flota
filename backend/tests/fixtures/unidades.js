// Entradas de los casos T-01 a T-12 (docs/reglas_de_riesgo.md, 12).
// En todos: intervalo de 50,000 km y lectura de códigos con fecha, salvo T-12.
import { CODIGOS_FALLA } from '../../src/data/semilla.js';

export const CATALOGOS = { codigos_falla: CODIGOS_FALLA };
export const HOY = new Date('2026-12-09T12:00:00-06:00');

export const unidad = (datos = {}) => ({
  id: 'U-T',
  tipo_unidad: 'autobus',
  anio: 2022,
  km_desde_servicio: 30000,
  intervalo_servicio_km: 50000,
  fecha_lectura_codigos: '2026-12-08',
  eventos_bruscos_100km: 2,
  ruta: { id: 'R-T', nombre: 'Ruta de prueba', condicion: 'ciudad' },
  codigos: [],
  datos_extra: {},
  ...datos,
});

export const ruta = (condicion) =>
  condicion ? { id: 'R-T', nombre: 'Ruta de prueba', condicion } : null;
export const codigo = (c) => [{ codigo: c, activo: true, fecha_detectado: '2026-12-07' }];
