// Varios reportes pendientes por unidad: manda el más grave, no el último.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarConReportes, reportesPendientes } from '../src/rules/riesgo.js';
import { CATALOGOS, HOY, ruta, unidad } from './fixtures/unidades.js';

const reporte = (id, fecha, datos_extraidos) => ({ id, fecha, texto_original: null, datos_extraidos });
const frenos = reporte(1, '2026-12-09T14:00:00Z', {
  sistema: 'frenos',
  sintoma: 'vibración al frenar',
  falla_en_tablero: true,
});
const llantas = reporte(2, '2026-12-09T20:00:00Z', { sistema: 'llantas', sintoma: 'presión baja' });

test('una falla nueva de llantas no tapa la de frenos anterior', () => {
  const u = unidad({ km_desde_servicio: 20000, ruta: ruta('sierra'), reportes: [llantas, frenos] });
  const r = evaluarConReportes(u, CATALOGOS, HOY);
  const soloUltimo = evaluarConReportes({ ...u, reportes: [llantas] }, CATALOGOS, HOY);
  assert.equal(r.sistema_principal, 'frenos');
  assert.equal(r.nivel, 'rojo');
  assert.ok(r.puntaje >= soloUltimo.puntaje);
});

test('los reportes anteriores al último servicio quedan resueltos', () => {
  const u = unidad({ fecha_ultimo_servicio: '2026-12-09', reportes: [llantas, frenos] });
  assert.deepEqual(reportesPendientes(u), []);
  const sinServicio = unidad({ reportes: [llantas, frenos] });
  assert.deepEqual(
    reportesPendientes(sinServicio).map((r) => r.id),
    [2, 1],
  );
});

test('sin reportes pendientes evalúa solo con los datos de la unidad', () => {
  const u = unidad({ km_desde_servicio: 20000, reportes: [] });
  const r = evaluarConReportes(u, CATALOGOS, HOY);
  assert.equal(r.factores.some((f) => f.id === 'P-06'), false);
});

test('evaluarPorSistema da un resultado por sistema, el más grave primero', async () => {
  const { evaluarPorSistema } = await import('../src/services/evaluaciones.service.js');
  const u = unidad({ km_desde_servicio: 20000, ruta: ruta('sierra'), reportes: [llantas, frenos] });
  const s = evaluarPorSistema(u, CATALOGOS, HOY);
  assert.deepEqual(
    s.map((x) => x.sistema),
    ['frenos', 'llantas'],
  );
  assert.equal(s[0].nivel, 'rojo');
  assert.equal(s[0].reportes, 1);
});
