// Resultado de la inspección del taller (RF-36). La agenda (RF-25) sigue pendiente.
import { datos } from '../data/index.js';
import { ErrorApp } from '../utils/errores.js';

export const ESTADOS_ORDEN = ['programada', 'en_taller'];
const ALERTA = ['si', 'en_parte', 'no'];

// El servicio de la orden abierta: la unidad sigue en taller y el resultado es posterior al último
// servicio registrado. Cuando coordinación libere la unidad (reglas 13.3) deja de contar.
export function servicioActual(unidad) {
  const s = unidad.ultimo_servicio;
  if (!s || s.devuelto_en || !ESTADOS_ORDEN.includes(unidad.estado_mantenimiento)) return null;
  if (unidad.fecha_ultimo_servicio && s.fecha.slice(0, 10) <= unidad.fecha_ultimo_servicio)
    return null;
  return s;
}

const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);

function leerCostos(costos = []) {
  if (!Array.isArray(costos)) throw new ErrorApp(400, 'Los costos deben ser una lista.');
  return costos.map(({ concepto, monto } = {}) => {
    const c = texto(concepto);
    const n = Number(String(monto ?? '').replaceAll(',', ''));
    if (!c) throw new ErrorApp(400, 'Cada gasto necesita un concepto.');
    if (monto === '' || monto === null || !Number.isFinite(n) || n < 0) {
      throw new ErrorApp(400, `El monto de "${c}" debe ser un número mayor o igual a 0.`);
    }
    return { concepto: c, monto: n };
  });
}

// El técnico envía lo que encontró. Una vez enviado ya no se edita (wireframe 10).
export async function registrarServicio(id, entrada = {}, numero_empleado = null) {
  const unidad = await datos.obtenerUnidad(id);
  if (!unidad) throw new ErrorApp(404, `No encontramos la unidad ${id}.`);
  if (!ESTADOS_ORDEN.includes(unidad.estado_mantenimiento)) {
    throw new ErrorApp(409, `${id} no tiene una orden de taller abierta.`);
  }
  if (servicioActual(unidad)) {
    throw new ErrorApp(
      409,
      `Ya se envió el resultado de ${id}. Si falta algo, avisa a coordinación.`,
    );
  }
  if (!ALERTA.includes(entrada.alerta_correcta)) {
    throw new ErrorApp(400, 'Indica si la alerta de MILLA era correcta: sí, en parte o no.');
  }

  const costos = leerCostos(entrada.costos);
  const servicio = await datos.guardarServicio({
    unidad_id: id,
    numero_empleado,
    codigo_confirmado: texto(entrada.codigo_confirmado)?.toUpperCase() ?? null,
    alerta_correcta: entrada.alerta_correcta,
    hallazgos: texto(entrada.hallazgos),
    costos,
    costo_real: costos.length ? costos.reduce((t, c) => t + c.monto, 0) : null,
  });
  // La unidad queda en taller hasta que coordinación revise el resultado y la libere.
  await datos.actualizarUnidad(id, { estado_mantenimiento: 'en_taller' });
  return servicio;
}
