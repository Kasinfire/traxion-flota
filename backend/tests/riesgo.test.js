// Casos T-01 a T-12 de docs/reglas_de_riesgo.md, sección 12 (RNF-08).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compararPrioridad, evaluarUnidad } from '../src/rules/riesgo.js';
import { costoDeEsperar } from '../src/rules/costos.js';
import { ErrorApp } from '../src/utils/errores.js';
import { CATALOGOS, HOY, codigo, ruta, unidad } from './fixtures/unidades.js';
import { evaluarFlota, evaluarTodas } from '../src/services/evaluaciones.service.js';
import { candidatasReasignacion } from '../src/rules/reasignacion.js';
import { datos } from '../src/data/index.js';
import { COSTOS_SISTEMA } from '../src/data/semilla.js';
import { porSistema } from '../src/rules/costos.js';

const costos = porSistema(COSTOS_SISTEMA);

const evaluar = (u, r = null) => evaluarUnidad(unidad(u), r, CATALOGOS, HOY);
const vibracion = { sistema: 'frenos', sintoma: 'vibración al frenar' };
const conBalatas = { datos_extra: { fecha_cambio_balatas: '2026-08-01' } };

test('T-01 caso del reto con código: rojo, intervenir, inmediata, S-03, puntaje 100', () => {
  const r = evaluar(
    { km_desde_servicio: 82000, codigos: codigo('C1201'), ruta: ruta('sierra') },
    vibracion,
  );
  assert.equal(r.regla_seguridad, 'S-03');
  assert.equal(r.puntaje_base, 95);
  assert.equal(r.puntaje, 100);
  assert.equal(r.nivel, 'rojo');
  assert.equal(r.accion, 'intervenir');
  assert.equal(r.urgencia_nivel, 'inmediata');
  assert.deepEqual(r.faltantes, ['fecha_cambio_balatas']);
  assert.equal(r.confianza, 'media');
  assert.deepEqual(r.reglas_piso_aplicadas, []);
});

test('T-02 seguridad por código crítico en frenos: S-01 y F-03', () => {
  const r = evaluar({ km_desde_servicio: 20000, codigos: codigo('C1210'), ...conBalatas });
  assert.equal(r.puntaje, 45);
  assert.equal(r.nivel_por_puntaje, 'amarillo');
  assert.equal(r.nivel, 'rojo');
  assert.equal(r.accion, 'intervenir');
  assert.equal(r.regla_seguridad, 'S-01');
  assert.deepEqual(r.reglas_piso_aplicadas, ['F-03']);
});

test('T-03 seguridad por reporte "El pedal se va al fondo": S-02 y F-03', () => {
  const r = evaluar(
    { km_desde_servicio: 15000, ...conBalatas },
    {
      texto_original: 'El pedal se va al fondo',
      sistema: 'frenos',
      sintoma: 'el pedal se va al fondo',
    },
  );
  assert.equal(r.puntaje, 20);
  assert.equal(r.nivel, 'rojo');
  assert.equal(r.regla_seguridad, 'S-02');
  assert.deepEqual(r.reglas_piso_aplicadas, ['F-03']);
});

test('T-04 unidad sana: verde, mantener, confianza alta', () => {
  const r = evaluar({ km_desde_servicio: 30000 });
  assert.equal(r.puntaje, 0);
  assert.equal(r.nivel, 'verde');
  assert.equal(r.accion, 'mantener');
  assert.equal(r.confianza, 'alta');
  assert.deepEqual(r.reglas_piso_aplicadas, []);
});

test('T-05 piso por servicio vencido: amarillo por F-01', () => {
  const r = evaluar({ km_desde_servicio: 85000, ruta: ruta('sierra') });
  assert.equal(r.puntaje, 39);
  assert.equal(r.nivel, 'amarillo');
  assert.equal(r.accion, 'revisar');
  assert.equal(r.confianza, 'alta');
  assert.deepEqual(r.reglas_piso_aplicadas, ['F-01']);
});

test('T-06 piso por vencido y confianza baja: F-01 y F-02', () => {
  const r = evaluar({
    km_desde_servicio: 60000,
    codigos: codigo('P0300'),
    ruta: ruta('carretera'),
  });
  assert.equal(r.puntaje, 39);
  assert.equal(r.nivel, 'amarillo');
  assert.equal(r.confianza, 'baja');
  assert.deepEqual(r.faltantes, ['nivel_aceite', 'temperatura_operacion']);
  assert.deepEqual(r.reglas_piso_aplicadas, ['F-01', 'F-02']);
});

test('T-07 rojo por suma de señales: puntaje 72, urgencia alta', () => {
  const r = evaluar(
    {
      km_desde_servicio: 55000,
      codigos: codigo('C0750'),
      ruta: ruta('carretera'),
      datos_extra: { presion_llantas: '95 psi', profundidad_dibujo: '5 mm' },
    },
    { sistema: 'llantas', sintoma: 'se va de lado' },
  );
  assert.equal(r.puntaje_base, 65);
  assert.equal(r.puntaje, 72);
  assert.equal(r.nivel, 'rojo');
  assert.equal(r.urgencia_nivel, 'alta');
  assert.equal(r.regla_seguridad, null);
});

test('T-08 amarillo normal: puntaje 50', () => {
  const r = evaluar({
    km_desde_servicio: 70000,
    codigos: codigo('P0520'),
    datos_extra: { nivel_aceite: 'normal', temperatura_operacion: 'normal' },
  });
  assert.equal(r.puntaje, 50);
  assert.equal(r.nivel, 'amarillo');
  assert.equal(r.confianza, 'alta');
  assert.deepEqual(r.reglas_piso_aplicadas, []);
  assert.equal(r.factor_principal, 'P-04');
});

test('T-09 caso literal del reto sin código: S-03, confianza baja', () => {
  const r = evaluar(
    { km_desde_servicio: 82000, ruta: ruta('sierra') },
    {
      texto_original: 'tiene falla en frenos y vibra al frenar en la bajada',
      ...vibracion,
      falla_en_tablero: true,
    },
  );
  assert.equal(r.regla_seguridad, 'S-03');
  assert.equal(r.factor_principal, 'S-03');
  assert.equal(r.puntaje_base, 95);
  assert.equal(r.puntaje, 100);
  assert.equal(r.nivel, 'rojo');
  assert.equal(r.urgencia_nivel, 'inmediata');
  assert.deepEqual(r.faltantes, ['codigo_exacto', 'fecha_cambio_balatas']);
  assert.equal(r.confianza, 'baja');
  assert.deepEqual(
    r.factores.map((f) => [f.id, f.puntos]),
    [
      ['P-04', 35],
      ['P-03', 30],
      ['P-06', 20],
      ['P-07', 10],
    ],
  );
});

test('T-10 unidad sin datos: amarillo por F-02', () => {
  const r = evaluar({ km_desde_servicio: null, ruta: null });
  assert.equal(r.puntaje, 39);
  assert.equal(r.multiplicador, 1.3);
  assert.equal(r.nivel, 'amarillo');
  assert.equal(r.confianza, 'baja');
  assert.deepEqual(r.faltantes, ['km_desde_servicio', 'condicion_ruta']);
  assert.deepEqual(r.reglas_piso_aplicadas, ['F-02']);
});

test('T-11 validación: km negativo o intervalo 0 lanzan error', () => {
  assert.throws(
    () => evaluar({ km_desde_servicio: -5 }),
    (e) => e instanceof ErrorApp && e.status === 400,
  );
  assert.throws(
    () => evaluar({ intervalo_servicio_km: 0 }),
    (e) => e instanceof ErrorApp && e.status === 400,
  );
  assert.throws(() => evaluar({}, { sistema: 'turbo', sintoma: 'ruido' }), ErrorApp);
});

test('T-12 códigos sin lectura: amarillo por F-02', () => {
  const r = evaluar({ km_desde_servicio: 30000, fecha_lectura_codigos: null });
  assert.equal(r.puntaje, 0);
  assert.equal(r.nivel, 'amarillo');
  assert.equal(r.confianza, 'baja');
  assert.deepEqual(r.faltantes, ['codigos_activos']);
  assert.deepEqual(r.reglas_piso_aplicadas, ['F-02']);
});

test('S-02 no se confunde con acentos ni mayúsculas, y la casilla de peligro lo activa directo', () => {
  assert.equal(evaluar({}, { texto_original: 'Sale HUMO del motor' }).regla_seguridad, 'S-02');
  assert.equal(
    evaluar({}, { texto_original: 'La dirección dura de repente' }).regla_seguridad,
    'S-02',
  );
  assert.equal(evaluar({}, { senal_peligro: true }).regla_seguridad, 'S-02');
  assert.equal(evaluar({}, { texto_original: 'fuga de aire' }).regla_seguridad, null);
});

test('Costo de esperar: frenos 63,000 y verde sin costo (reglas 13.1)', () => {
  assert.equal(costoDeEsperar({ nivel: 'rojo', sistema_principal: 'frenos' }, costos), 63000);
  assert.equal(costoDeEsperar({ nivel: 'amarillo', sistema_principal: null }, costos), 52000);
  assert.equal(costoDeEsperar({ nivel: 'verde', sistema_principal: 'motor' }, costos), null);
});

test('Orden de prioridad: seguridad con puntaje 20 va arriba de una roja con 72 (reglas 10.1)', () => {
  const s02 = { regla_seguridad: 'S-02', nivel: 'rojo', puntaje: 20, confianza: 'alta' };
  const roja = { regla_seguridad: null, nivel: 'rojo', puntaje: 72, confianza: 'alta' };
  const baja = { regla_seguridad: null, nivel: 'amarillo', puntaje: 39, confianza: 'baja' };
  const alta = { regla_seguridad: null, nivel: 'amarillo', puntaje: 39, confianza: 'alta' };
  assert.deepEqual([alta, roja, baja, s02].sort(compararPrioridad), [s02, roja, baja, alta]);
});

test('Flota de la demo: orden y totales de los wireframes', async () => {
  const flota = evaluarFlota(await datos.listarUnidades(), await datos.catalogos(), HOY);
  assert.deepEqual(
    flota.slice(0, 8).map((u) => u.id),
    ['U-07', 'U-03', 'U-11', 'U-05', 'U-14', 'U-16', 'U-09', 'U-02'],
  );
  const cuenta = (nivel) => flota.filter((u) => u.evaluacion.nivel === nivel).length;
  assert.deepEqual([cuenta('rojo'), cuenta('amarillo'), cuenta('verde')], [3, 5, 8]);
  assert.equal(flota.filter((u) => u.evaluacion.confianza === 'baja').length, 4);
  assert.equal(
    flota.reduce((s, u) => s + (u.costo_de_esperar ?? 0), 0),
    606000,
  );
});

test('Reasignación: U-07 en sierra la cubre un autobús verde de ciudad (reglas 13.2)', async () => {
  const catalogos = await datos.catalogos();
  const flota = evaluarTodas(await datos.listarUnidades(), catalogos, HOY);
  const r = candidatasReasignacion(
    flota.find((f) => f.unidad.id === 'U-07'),
    flota,
    catalogos,
    HOY,
  );
  assert.equal(r.aplica, true);
  assert.equal(r.sugerida, 'U-12');
  assert.ok(r.candidatas.every((c) => c.nivel_proyectado === 'verde'));
  assert.ok(!r.candidatas.some((c) => ['U-13', 'U-06', 'U-10'].includes(c.id)));
  const u11 = candidatasReasignacion(
    flota.find((f) => f.unidad.id === 'U-11'),
    flota,
    catalogos,
    HOY,
  );
  assert.equal(u11.aplica, false);
});

test.todo('Botones: frenos + vibración + falla en tablero activa S-03 (reglas 5.5)');
