import assert from 'node:assert/strict';
import { test } from 'node:test';
import { turnoAgente } from '../src/agent/agente.js';
import { siguienteTurno } from '../src/agent/conversacion.js';
import { armarReporte } from '../src/agent/herramientas.js';
import { datos } from '../src/data/index.js';

const usuario = (...textos) => textos.map((texto) => ({ rol: 'usuario', texto }));
const CASO_RETO = [
  'Sí, estoy en ruta',
  'No, nada de esto',
  'Frenos',
  'Vibración al frenar',
  'Sí',
  'No lo sé',
  'No sé',
];

test('Agente: pregunta paso a paso y confirma antes de evaluar (RF-05 a RF-09)', () => {
  assert.equal(siguienteTurno([]).tipo, 'pregunta');
  const confirmacion = siguienteTurno(usuario(...CASO_RETO));
  assert.equal(confirmacion.tipo, 'confirmacion');
  assert.equal(confirmacion.datos_extraidos.sistema, 'frenos');
  assert.equal(confirmacion.datos_extraidos.fecha_cambio_balatas, null);
});

test('Agente: el sistema escrito con palabras se reconoce', () => {
  const t = siguienteTurno(usuario('No, estoy en patio o taller', 'se calienta mucho el motor'));
  assert.equal(t.datos_extraidos.categoria, 'Motor');
  assert.equal(t.datos_extraidos.sistema, 'motor');
});

test('Agente: "No sé" queda null en el reporte, nunca 0', () => {
  const t = siguienteTurno(usuario(...CASO_RETO, 'Sí'));
  const reporte = armarReporte(t.est, t.config.sistema);
  assert.equal(reporte.sistema, 'frenos');
  assert.equal(reporte.falla_en_tablero, true);
  assert.equal(reporte.datos_extra.fecha_cambio_balatas, null);
});

test('Agente: el caso del reto guarda el reporte y da Rojo · Inmediata por S-03', async () => {
  const antes = (await datos.obtenerUnidad('U-07')).reportes.length;
  const r = await turnoAgente({
    unidad_id: 'U-07',
    mensajes: usuario(...CASO_RETO, 'Sí'),
    numero_empleado: '40218',
  });
  assert.equal(r.tipo, 'resultado');
  assert.equal(r.resultado.nivel, 'rojo');
  assert.equal(r.resultado.urgencia_nivel, 'inmediata');
  assert.equal(r.resultado.regla_seguridad, 'S-03');
  assert.equal(r.origen_explicacion, 'plantilla');
  assert.ok(!('texto_libre' in r.datos_extraidos));
  const despues = (await datos.obtenerUnidad('U-07')).reportes;
  assert.equal(despues.length, antes + 1);
  assert.ok(despues.some((x) => x.datos_extraidos?.sintoma === 'Vibración al frenar'));
});
