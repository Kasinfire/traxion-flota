// Junta los datos de la unidad y el reporte, llama al motor y guarda la evaluación (RF-18).
// Sin cálculos de riesgo aquí: todo sale de rules/.
import costos from '../config/costos.json' with { type: 'json' };
import { datos } from '../data/index.js';
import { costoDeEsperar } from '../rules/costos.js';
import {
  compararPrioridad,
  evaluarConReportes,
  evaluarUnidad,
  reporteGuardado,
  reportesPendientes,
} from '../rules/riesgo.js';
import { ErrorApp } from '../utils/errores.js';
import { servicioActual } from './taller.service.js';

// Forma de cada unidad en GET /api/unidades (REQUERIMIENTOS 2.3).
function resumen(unidad, evaluacion) {
  return {
    id: unidad.id,
    tipo_unidad: unidad.tipo_unidad,
    ruta: unidad.ruta
      ? { id: unidad.ruta.id, nombre: unidad.ruta.nombre, condicion: unidad.ruta.condicion }
      : null,
    estado_mantenimiento: unidad.estado_mantenimiento,
    servicio_actual: servicioActual(unidad),
    ...resumenReportes(unidad),
    costo_de_esperar: costoDeEsperar(evaluacion, costos),
    evaluacion,
  };
}

// Cuántos reportes del operador siguen pendientes y de qué sistemas. Si son 0 y la unidad pide
// atención, la alerta salió de las reglas de MILLA (servicio vencido, datos faltantes, códigos).
function resumenReportes(unidad) {
  const pendientes = reportesPendientes(unidad);
  const sistemas = [
    ...new Set(pendientes.map((r) => r.datos_extraidos?.sistema).filter(Boolean)),
  ];
  return { reportes_pendientes: pendientes.length, sistemas_reportados: sistemas };
}

// Cada unidad completa con su evaluación actual (el más grave de sus reportes pendientes).
export const evaluarTodas = (unidades, catalogos, hoy = new Date()) =>
  unidades.map((unidad) => ({
    unidad,
    evaluacion: evaluarConReportes(unidad, catalogos, hoy),
  }));

// Resumen de cada unidad ordenado por prioridad (reglas 10.1).
export function evaluarFlota(unidades, catalogos, hoy = new Date()) {
  return evaluarTodas(unidades, catalogos, hoy)
    .map(({ unidad, evaluacion }) => resumen(unidad, evaluacion))
    .sort((a, b) => compararPrioridad(a.evaluacion, b.evaluacion));
}

// Un resultado por sistema con problema, para el detalle: cada reporte pendiente se evalúa por su
// cuenta y por sistema queda el más grave. Sin reportes, el sistema que marcó la evaluación.
export function evaluarPorSistema(unidad, catalogos, hoy = new Date()) {
  const porSistema = new Map();
  const anotar = (sistema, e, reporte) => {
    if (!sistema) return;
    const previo = porSistema.get(sistema);
    const reportes = (previo?.reportes ?? 0) + (reporte ? 1 : 0);
    const gana = !previo || compararPrioridad(e, previo.evaluacion) < 0;
    porSistema.set(sistema, { sistema, reportes, evaluacion: gana ? e : previo.evaluacion });
  };
  for (const r of reportesPendientes(unidad)) {
    const e = evaluarUnidad(unidad, reporteGuardado(r), catalogos, hoy);
    anotar(r.datos_extraidos?.sistema ?? e.sistema_principal, e, r);
  }
  const general = evaluarUnidad(unidad, null, catalogos, hoy);
  if (general.nivel !== 'verde') anotar(general.sistema_principal, general, null);
  return [...porSistema.values()]
    .sort((a, b) => compararPrioridad(a.evaluacion, b.evaluacion))
    .map(({ sistema, reportes, evaluacion: e }) => ({
      sistema,
      reportes,
      nivel: e.nivel,
      puntaje: e.puntaje,
      regla_seguridad: e.regla_seguridad,
    }));
}

export async function evaluacionActual(unidad) {
  return evaluarConReportes(unidad, await datos.catalogos());
}

// Un reporte nuevo (chat o botones): valida, corre el motor y guarda reporte y evaluación.
// `reporte` tiene la forma de rules/riesgo.js; `texto_original` es lo que escribió el operador.
export async function evaluarReporte({
  unidad_id,
  reporte,
  numero_empleado = null,
  canal = 'chat',
  conversacion = [],
}) {
  const unidad = await datos.obtenerUnidad(unidad_id);
  if (!unidad) throw new ErrorApp(404, `No encontramos la unidad ${unidad_id}.`);
  const catalogos = await datos.catalogos();

  // Si el motor rechaza los datos lanza ErrorApp(400) y no se guarda nada. Los reportes que ya
  // estaban pendientes también cuentan: avisar de las llantas no borra una alerta de frenos.
  const nueva = evaluarUnidad(unidad, reporte, catalogos);
  const resultado = [
    nueva,
    ...reportesPendientes(unidad).map((r) => evaluarUnidad(unidad, reporteGuardado(r), catalogos)),
  ].sort(compararPrioridad)[0];

  const { texto_original = null, ...datos_extraidos } = reporte ?? {};
  const guardado = await datos.guardarReporte({
    unidad_id,
    numero_empleado,
    canal,
    texto_original,
    datos_extraidos,
    conversacion,
  });
  await datos.guardarEvaluacion({
    unidad_id,
    reporte_id: guardado.id,
    decidido_por: numero_empleado,
    puntaje: resultado.puntaje,
    nivel: resultado.nivel,
    accion: resultado.accion,
    urgencia_nivel: resultado.urgencia_nivel,
    confianza: resultado.confianza,
    version_reglas: resultado.version_reglas,
    resultado,
  });
  return resultado;
}
