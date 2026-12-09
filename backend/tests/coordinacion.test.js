// Flujo de coordinación sobre los datos en memoria: agenda (reglas 13.4), liberar y regresar al
// taller (reglas 13.3), y captura de datos extra. dotenv no pisa variables ya puestas.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.FUENTE_DATOS = 'memoria';
const unidades = await import('../src/services/unidades.service.js');
const agenda = await import('../src/services/agenda.service.js');
const { registrarServicio } = await import('../src/services/taller.service.js');
const { hoyFlota } = await import('../src/utils/fechas.js');

const programar = async (id, cita) =>
  agenda.programar(await unidades.buscarUnidad(id), cita, '10032');

test('la agenda no deja empalmar dos unidades en la misma bahía', async () => {
  // U-03 está en Bahía 1 de 12:30 a 15:30 en la semilla.
  await assert.rejects(
    programar('U-07', { bahia: '1', hora_inicio: '13:00', duracion_horas: 2 }),
    /ocupada por U-03/,
  );
  await assert.rejects(
    programar('U-07', { bahia: '1', hora_inicio: '17:00', duracion_horas: 3 }),
    /trabaja de 8:00 a 18:00/,
  );
});

test('el primer hueco respeta las citas de la bahía', () => {
  const citas = [{ bahia: '1', hora_inicio: '08:00', duracion_horas: 3 }];
  assert.equal(agenda.primerHueco({ citas, bahia: '1', duracion: 2 }), '11:00');
  assert.equal(agenda.primerHueco({ citas, bahia: '2', duracion: 2 }), '08:00');
});

test('programar, taller, regresar y liberar: la unidad vuelve en verde', async () => {
  await programar('U-07', { bahia: '1', hora_inicio: '08:00', duracion_horas: 3 });
  let u = await unidades.obtenerDetalle('U-07');
  assert.equal(u.estado_mantenimiento, 'programada');
  assert.equal(u.cita.bahia, '1');
  await assert.rejects(
    programar('U-07', { bahia: '2', hora_inicio: '08:00', duracion_horas: 1 }),
    /orden de taller abierta/,
  );

  await unidades.cambiarEstado('U-07', 'en_taller');
  await registrarServicio(
    'U-07',
    { alerta_correcta: 'si', costos: [{ concepto: 'Balatas', monto: 4000 }] },
    '20511',
  );
  u = await unidades.obtenerDetalle('U-07');
  assert.equal(u.servicio_actual.tecnico, 'Jorge Pérez');

  u = await unidades.regresarAlTaller('U-07', 'Falta la mano de obra');
  assert.equal(u.servicio_actual, null);
  assert.equal(u.devolucion.comentario, 'Falta la mano de obra');
  await assert.rejects(unidades.regresarAlTaller('U-07', 'otra vez'), /no tiene un resultado/);

  await registrarServicio(
    'U-07',
    { alerta_correcta: 'si', costos: [{ concepto: 'Balatas', monto: 4000 }] },
    '20511',
  );
  u = await unidades.liberar('U-07');
  assert.equal(u.estado_mantenimiento, 'liberada');
  assert.equal(u.km_desde_servicio, 0);
  assert.equal(u.fecha_ultimo_servicio, hoyFlota());
  // El reporte de antes del servicio ya no pesa: sin él, U-07 queda en verde.
  assert.equal(u.evaluacion.nivel, 'verde');
  assert.equal(u.cita, null);
  const cita = (await agenda.agendaDelDia()).citas.find((c) => c.unidad_id === 'U-07');
  assert.equal(cita.estado, 'terminada');
});

test('solo se libera una unidad en taller', async () => {
  await assert.rejects(unidades.liberar('U-09'), /no está en taller/);
});

test('capturar datos extra sube la confianza; vacío queda como sin dato', async () => {
  const antes = await unidades.obtenerDetalle('U-14');
  assert.deepEqual(antes.evaluacion.faltantes, ['nivel_aceite', 'temperatura_operacion']);
  let u = await unidades.actualizarDatos('U-14', {
    datos_extra: { nivel_aceite: 'bajo', temperatura_operacion: '' },
  });
  assert.deepEqual(u.evaluacion.faltantes, ['temperatura_operacion']);
  assert.equal(u.datos_extra.temperatura_operacion, null);
  u = await unidades.actualizarDatos('U-14', { datos_extra: { temperatura_operacion: '92 °C' } });
  assert.deepEqual(u.evaluacion.faltantes, []);
  await assert.rejects(
    unidades.actualizarDatos('U-14', { datos_extra: { color: 'rojo' } }),
    /no es un dato/,
  );
});

test('capturar el código exacto lo agrega como código activo', async () => {
  const u = await unidades.actualizarDatos('U-16', { codigo: 'c1201' });
  assert.ok(u.codigos.some((c) => c.codigo === 'C1201' && c.activo));
  await assert.rejects(unidades.actualizarDatos('U-16', { codigo: 'X999' }), /No encontramos/);
});
