// Datos mínimos, datos extra por sistema y confianza (docs/reglas_de_riesgo.md, 5).
import { DATOS_EXTRA } from './config.js';

const sinDato = (v) => v === null || v === undefined || v === '';

// `codigos` son los códigos activos ya resueltos (con sistema y gravedad), incluida la falla sin código.
export function calcularFaltantes({ unidad, reporte, codigos, sistemasInvolucrados }) {
  const minimos = [];
  if (sinDato(unidad.km_desde_servicio)) minimos.push('km_desde_servicio');
  if (sinDato(unidad.ruta?.condicion)) minimos.push('condicion_ruta');
  if (sinDato(unidad.fecha_lectura_codigos)) minimos.push('codigos_activos');

  const extra = [];
  if (codigos.some((c) => c.gravedad === 'desconocida')) extra.push('codigo_exacto');

  // Un "no sé" del reporte (null) no borra el dato que coordinación capturó después en la unidad.
  const delReporte = Object.entries(reporte?.datos_extra ?? {}).filter(([, v]) => !sinDato(v));
  const datos = { ...(unidad.datos_extra ?? {}), ...Object.fromEntries(delReporte) };
  for (const sistema of sistemasInvolucrados) {
    for (const campo of DATOS_EXTRA[sistema] ?? []) {
      if (sinDato(datos[campo])) extra.push(campo);
    }
  }

  // Respuestas "No sé" de la captura con botones (reglas 5.5) que no son un dato de la tabla anterior.
  for (const campo of reporte?.no_sabe ?? []) extra.push(campo);

  const faltantes = [...new Set([...minimos, ...extra])];
  return { faltantes, faltaMinimo: minimos.length > 0 };
}

export function calcularConfianza({ faltantes, faltaMinimo }) {
  if (faltaMinimo || faltantes.length >= 2) return 'baja';
  return faltantes.length === 1 ? 'media' : 'alta';
}
