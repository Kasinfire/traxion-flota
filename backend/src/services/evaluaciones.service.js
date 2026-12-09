// Junta los datos de la unidad y el reporte, llama al motor y guarda la evaluación (RF-18).
// Sin cálculos de riesgo aquí: todo sale de rules/.
import costos from '../config/costos.json' with { type: 'json' };
import { datos } from '../data/index.js';
import { costoDeEsperar } from '../rules/costos.js';
import { compararPrioridad, evaluarUnidad } from '../rules/riesgo.js';
import { ErrorApp } from '../utils/errores.js';

// Un reporte guardado tiene el texto aparte; el motor lo recibe junto con los datos extraídos.
const aReporte = (r) =>
  r ? { texto_original: r.texto_original ?? null, ...(r.datos_extraidos ?? {}) } : null;

// Forma de cada unidad en GET /api/unidades (REQUERIMIENTOS 2.3).
function resumen(unidad, evaluacion) {
  return {
    id: unidad.id,
    tipo_unidad: unidad.tipo_unidad,
    ruta: unidad.ruta
      ? { id: unidad.ruta.id, nombre: unidad.ruta.nombre, condicion: unidad.ruta.condicion }
      : null,
    estado_mantenimiento: unidad.estado_mantenimiento,
    costo_de_esperar: costoDeEsperar(evaluacion, costos),
    evaluacion,
  };
}

// Evalúa cada unidad con su último reporte y la ordena por prioridad (reglas 10.1).
export function evaluarFlota(unidades, catalogos, hoy = new Date()) {
  return unidades
    .map((u) => resumen(u, evaluarUnidad(u, aReporte(u.ultimo_reporte), catalogos, hoy)))
    .sort((a, b) => compararPrioridad(a.evaluacion, b.evaluacion));
}

export async function evaluacionActual(unidad) {
  return evaluarUnidad(unidad, aReporte(unidad.ultimo_reporte), await datos.catalogos());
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

  // Si el motor rechaza los datos lanza ErrorApp(400) y no se guarda nada.
  const resultado = evaluarUnidad(unidad, reporte, catalogos);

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
