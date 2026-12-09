// Base en memoria con los datos de semilla.js. Se reinicia cada vez que arranca el servidor.
// Misma interfaz que data/supabase.js.
import { CODIGOS_FALLA, EMPLEADOS, REPORTES, RUTAS, UNIDAD_CODIGOS, UNIDADES } from './semilla.js';

const copia = (x) => structuredClone(x);
const tablas = {
  unidades: copia(UNIDADES),
  unidad_codigos: copia(UNIDAD_CODIGOS),
  reportes: copia(REPORTES),
  evaluaciones: [],
  servicios: [],
};

function armar(u) {
  const reportes = tablas.reportes
    .filter((r) => r.unidad_id === u.id)
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  return {
    ...copia(u),
    ruta: copia(RUTAS.find((r) => r.id === u.ruta_id) ?? null),
    codigos: tablas.unidad_codigos
      .filter((c) => c.unidad_id === u.id)
      .map(({ codigo, activo, fecha_detectado }) => ({ codigo, activo, fecha_detectado })),
    ultimo_reporte: copia(reportes[0] ?? null),
    ultimo_servicio: copia(tablas.servicios.findLast((s) => s.unidad_id === u.id) ?? null),
  };
}

export const memoria = {
  listarUnidades: async () => tablas.unidades.map(armar),
  obtenerUnidad: async (id) => {
    const u = tablas.unidades.find((x) => x.id === id);
    return u ? armar(u) : null;
  },
  catalogos: async () => ({ codigos_falla: copia(CODIGOS_FALLA), rutas: copia(RUTAS) }),
  buscarEmpleado: async (numero) =>
    copia(EMPLEADOS.find((e) => e.numero_empleado === String(numero)) ?? null),
  actualizarUnidad: async (id, cambios) => {
    const u = tablas.unidades.find((x) => x.id === id);
    if (!u) return null;
    Object.assign(u, copia(cambios));
    return armar(u);
  },
  guardarReporte: async (reporte) => {
    const nuevo = {
      id: tablas.reportes.length + 1,
      fecha: new Date().toISOString(),
      ...copia(reporte),
    };
    tablas.reportes.push(nuevo);
    return copia(nuevo);
  },
  guardarEvaluacion: async (evaluacion) => {
    const nueva = {
      id: tablas.evaluaciones.length + 1,
      fecha: new Date().toISOString(),
      ...copia(evaluacion),
    };
    tablas.evaluaciones.push(nueva);
    return copia(nueva);
  },
  guardarServicio: async (servicio) => {
    const nuevo = {
      id: tablas.servicios.length + 1,
      fecha: new Date().toISOString(),
      ...copia(servicio),
    };
    tablas.servicios.push(nuevo);
    return copia(nuevo);
  },
};
