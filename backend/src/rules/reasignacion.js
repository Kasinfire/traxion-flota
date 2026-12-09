// Candidatas para cubrir la ruta de una unidad roja (docs/reglas_de_riesgo.md, 13.2). Función pura.
// `roja` y cada elemento de `flota` traen la unidad completa (con ruta, códigos y último reporte)
// y su evaluación actual: { unidad, evaluacion }.
import { evaluarUnidad, reporteGuardado } from './riesgo.js';

const RUTAS_EXIGENTES = ['sierra', 'carga_pesada'];

export function candidatasReasignacion(roja, flota, catalogos, hoy = new Date()) {
  const condicion = roja.unidad.ruta?.condicion;
  if (roja.evaluacion.nivel !== 'rojo' || !RUTAS_EXIGENTES.includes(condicion)) {
    return { aplica: false, candidatas: [], sugerida: null };
  }

  const candidatas = flota
    .filter(
      ({ unidad, evaluacion }) =>
        unidad.id !== roja.unidad.id &&
        evaluacion.nivel === 'verde' &&
        unidad.ruta?.condicion === 'ciudad' &&
        unidad.tipo_unidad === roja.unidad.tipo_unidad &&
        !unidad.cubre_ruta_de,
    )
    .map(({ unidad }) => {
      // Se recalcula su riesgo como si ya tuviera la ruta exigente. Solo sirve si sigue en verde.
      const proyectada = evaluarUnidad(
        { ...unidad, ruta: roja.unidad.ruta },
        reporteGuardado(unidad.ultimo_reporte),
        catalogos,
        hoy,
      );
      return {
        id: unidad.id,
        ruta_actual: unidad.ruta,
        puntaje_proyectado: proyectada.puntaje,
        nivel_proyectado: proyectada.nivel,
      };
    })
    .filter((c) => c.nivel_proyectado === 'verde')
    .sort((a, b) => a.puntaje_proyectado - b.puntaje_proyectado);

  return { aplica: true, candidatas, sugerida: candidatas[0]?.id ?? null };
}
