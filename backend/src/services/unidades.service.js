// Flota, detalle, corrección de datos y estado de seguimiento. La evaluación sale del motor.
import costos from '../config/costos.json' with { type: 'json' };
import { datos } from '../data/index.js';
import { desgloseCosto } from '../rules/costos.js';
import { candidatasReasignacion } from '../rules/reasignacion.js';
import { validarUnidad } from '../rules/validacion.js';
import { ErrorApp } from '../utils/errores.js';
import { servicioActual } from './taller.service.js';
import { evaluacionActual, evaluarFlota, evaluarTodas } from './evaluaciones.service.js';

// `estado` acepta uno o varios separados por coma, por ejemplo 'programada,en_taller' para el taller.
export async function listarFlota({ estado } = {}) {
  const flota = evaluarFlota(await datos.listarUnidades(), await datos.catalogos());
  if (!estado) return flota;
  const estados = String(estado).split(',');
  return flota.filter((u) => estados.includes(u.estado_mantenimiento));
}

async function buscar(id) {
  const unidad = await datos.obtenerUnidad(id);
  if (!unidad) throw new ErrorApp(404, `No encontramos la unidad ${id}.`);
  return unidad;
}

// Reasignación de ruta (reglas 13.2). Si otra unidad ya la cubre, lo dice en lugar de sugerir.
export async function reasignacionDe(unidad, evaluacion) {
  const unidades = await datos.listarUnidades();
  const cubierta = unidades.find((u) => u.cubre_ruta_de === unidad.id);
  if (cubierta) return { aplica: false, cubierta_por: cubierta.id, candidatas: [], sugerida: null };
  const catalogos = await datos.catalogos();
  return candidatasReasignacion(
    { unidad, evaluacion },
    evaluarTodas(unidades, catalogos),
    catalogos,
  );
}

// Detalle para la vista de unidad y para la herramienta obtener_unidad del agente.
export async function obtenerDetalle(id) {
  const unidad = await buscar(id);
  const evaluacion = await evaluacionActual(unidad);
  const { codigos_falla, rutas } = await datos.catalogos();
  return {
    ...unidad,
    servicio_actual: servicioActual(unidad),
    evaluacion,
    costo: desgloseCosto(evaluacion, costos),
    reasignacion: await reasignacionDe(unidad, evaluacion),
    catalogos: { codigos_falla, rutas },
  };
}

// Tarjeta editable (RF-28). Vacío es null, nunca 0. Valida con las reglas V-01 a V-05 y reevalúa.
const CAMPOS_NUMERO = [
  'km_desde_servicio',
  'intervalo_servicio_km',
  'eventos_bruscos_100km',
  'anio',
];
const CAMPOS_TEXTO = ['ruta_id', 'fecha_lectura_codigos'];

export async function actualizarDatos(id, entrada = {}) {
  const unidad = await buscar(id);
  const cambios = {};
  for (const campo of CAMPOS_NUMERO) {
    if (!(campo in entrada)) continue;
    const v = entrada[campo];
    const n = v === '' || v === null ? null : Number(String(v).replaceAll(',', ''));
    if (n !== null && !Number.isFinite(n)) throw new ErrorApp(400, `"${v}" no es un número.`);
    cambios[campo] = n;
  }
  for (const campo of CAMPOS_TEXTO) {
    if (campo in entrada) cambios[campo] = entrada[campo] || null;
  }

  const { rutas } = await datos.catalogos();
  if (cambios.ruta_id && !rutas.some((r) => r.id === cambios.ruta_id)) {
    throw new ErrorApp(400, 'Esa ruta no existe.');
  }
  const ruta =
    'ruta_id' in cambios ? (rutas.find((r) => r.id === cambios.ruta_id) ?? null) : unidad.ruta;
  validarUnidad({ ...unidad, ...cambios, ruta });

  await datos.actualizarUnidad(id, cambios);
  return obtenerDetalle(id);
}

// Estado de seguimiento (RF-30). Cambiar el estado no borra la alerta.
// `liberada` necesita confirmar el servicio (reglas 13.3) y todavía no está.
const ESTADOS = ['sin_accion', 'pendiente', 'programada', 'en_taller'];

export async function cambiarEstado(id, estado) {
  await buscar(id);
  if (!ESTADOS.includes(estado)) {
    throw new ErrorApp(400, `El estado "${estado}" no es válido. Usa: ${ESTADOS.join(', ')}.`);
  }
  await datos.actualizarUnidad(id, { estado_mantenimiento: estado });
  return obtenerDetalle(id);
}
