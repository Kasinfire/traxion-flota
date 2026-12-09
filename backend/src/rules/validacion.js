// Reglas V-01 a V-05 (docs/reglas_de_riesgo.md, 3). Si algo no pasa, lanza ErrorApp(400) y el motor no corre.
import { ErrorApp } from '../utils/errores.js';
import { CONDICIONES, GRAVEDADES, SISTEMAS } from './config.js';

const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);

export function validarUnidad(unidad) {
  const errores = [];
  const km = unidad.km_desde_servicio;
  if (km !== null && km !== undefined && !(esNumero(km) && km >= 0)) {
    errores.push(
      'V-01: los km desde el servicio no pueden ser negativos. Déjalo vacío si no lo sabes.',
    );
  }
  const intervalo = unidad.intervalo_servicio_km;
  if (intervalo !== null && intervalo !== undefined && !(esNumero(intervalo) && intervalo > 0)) {
    errores.push('V-02: el intervalo de servicio debe ser mayor a 0. Déjalo vacío si no lo sabes.');
  }
  const condicion = unidad.ruta?.condicion;
  if (condicion !== null && condicion !== undefined && !CONDICIONES.includes(condicion)) {
    errores.push(`V-05: la condición de ruta "${condicion}" no está en el catálogo.`);
  }
  if (errores.length) throw new ErrorApp(400, errores[0], errores);
}

export function validarReporte(reporte, catalogos) {
  if (!reporte) return;
  const errores = [];
  if (reporte.sistema && !SISTEMAS.includes(reporte.sistema)) {
    errores.push(`V-03: el sistema "${reporte.sistema}" no está en el catálogo.`);
  }
  if (reporte.codigo) {
    const codigo = buscarCodigo(reporte.codigo, catalogos);
    if (!codigo) errores.push(`El código "${reporte.codigo}" no está en el catálogo de fallas.`);
    else if (!GRAVEDADES.includes(codigo.gravedad)) {
      errores.push(
        `V-04: la gravedad "${codigo.gravedad}" del código ${codigo.codigo} no está en el catálogo.`,
      );
    }
  }
  if (reporte.falla_en_tablero && !reporte.sistema) {
    errores.push('Para registrar una falla sin código hace falta saber el sistema.');
  }
  if (errores.length) throw new ErrorApp(400, errores[0], errores);
}

export const buscarCodigo = (codigo, catalogos) =>
  catalogos?.codigos_falla?.find((c) => c.codigo === String(codigo).toUpperCase().trim()) ?? null;

// Para el agente: quita lo que el LLM extrajo fuera de catálogo en vez de fallar (REQUERIMIENTOS 2.2).
// Regresa los datos limpios y la lista de campos descartados para que el agente vuelva a preguntar.
export function limpiarDatosExtraidos(datos = {}, catalogos) {
  const limpios = { ...datos };
  const descartados = [];
  if (limpios.sistema && !SISTEMAS.includes(limpios.sistema)) {
    descartados.push('sistema');
    limpios.sistema = null;
  }
  if (limpios.codigo && !buscarCodigo(limpios.codigo, catalogos)) {
    descartados.push('codigo');
    limpios.codigo = null;
  }
  // La gravedad nunca la pone el LLM: sale del catálogo.
  if ('gravedad' in limpios) {
    delete limpios.gravedad;
  }
  return { datos: limpios, descartados };
}
