// Base en memoria con los datos de semilla.js. Se reinicia cada vez que arranca el servidor.
// Misma interfaz que data/supabase.js.
import {
  AGENDA,
  CODIGOS_FALLA,
  COSTOS_SISTEMA,
  EMPLEADOS,
  REPORTES,
  RUTAS,
  SERVICIOS,
  UNIDAD_CODIGOS,
  UNIDADES,
} from './semilla.js';
import { porSistema } from '../rules/costos.js';

const copia = (x) => structuredClone(x);
const tablas = {
  unidades: copia(UNIDADES),
  unidad_codigos: copia(UNIDAD_CODIGOS),
  reportes: copia(REPORTES),
  evaluaciones: [],
  servicios: copia(SERVICIOS),
  agenda_taller: copia(AGENDA),
};

const siguienteId = (tabla) => Math.max(0, ...tabla.map((x) => x.id)) + 1;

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
    reportes: copia(reportes),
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
  catalogos: async () => ({
    codigos_falla: copia(CODIGOS_FALLA),
    rutas: copia(RUTAS),
    costos: porSistema(COSTOS_SISTEMA),
  }),
  buscarEmpleado: async (numero) =>
    copia(EMPLEADOS.find((e) => e.numero_empleado === String(numero)) ?? null),
  buscarCoordinacion: async () => copia(EMPLEADOS.find((e) => e.rol === 'coordinacion') ?? null),
  actualizarUnidad: async (id, cambios) => {
    const u = tablas.unidades.find((x) => x.id === id);
    if (!u) return null;
    Object.assign(u, copia(cambios));
    return armar(u);
  },
  guardarReporte: async (reporte) => {
    const nuevo = {
      id: siguienteId(tablas.reportes),
      fecha: new Date().toISOString(),
      ...copia(reporte),
    };
    tablas.reportes.push(nuevo);
    return copia(nuevo);
  },
  guardarEvaluacion: async (evaluacion) => {
    const nueva = {
      id: siguienteId(tablas.evaluaciones),
      fecha: new Date().toISOString(),
      ...copia(evaluacion),
    };
    tablas.evaluaciones.push(nueva);
    return copia(nueva);
  },
  guardarServicio: async (servicio) => {
    const nuevo = {
      id: siguienteId(tablas.servicios),
      fecha: new Date().toISOString(),
      ...copia(servicio),
    };
    tablas.servicios.push(nuevo);
    return copia(nuevo);
  },
  actualizarServicio: async (id, cambios) => {
    const s = tablas.servicios.find((x) => x.id === id);
    if (s) Object.assign(s, copia(cambios));
    return copia(s ?? null);
  },
  // Al liberar (reglas 13.3) los códigos quedan inactivos; capturar un código lo agrega activo.
  desactivarCodigos: async (unidad_id) => {
    for (const c of tablas.unidad_codigos) if (c.unidad_id === unidad_id) c.activo = false;
  },
  agregarCodigo: async (unidad_id, codigo, fecha_detectado) => {
    const ya = tablas.unidad_codigos.find(
      (c) => c.unidad_id === unidad_id && c.codigo === codigo && c.activo,
    );
    if (ya) return copia(ya);
    const nuevo = {
      id: siguienteId(tablas.unidad_codigos),
      unidad_id,
      codigo,
      fecha_detectado,
      activo: true,
    };
    tablas.unidad_codigos.push(nuevo);
    return copia(nuevo);
  },
  // Agenda del taller (reglas 13.4).
  listarAgenda: async ({ fecha, unidad_id } = {}) =>
    copia(
      tablas.agenda_taller
        .filter(
          (a) =>
            (!fecha || a.fecha_programada === fecha) && (!unidad_id || a.unidad_id === unidad_id),
        )
        .sort((a, b) =>
          `${a.fecha_programada} ${a.hora_inicio}`.localeCompare(
            `${b.fecha_programada} ${b.hora_inicio}`,
          ),
        ),
    ),
  guardarAgenda: async (cita) => {
    const nueva = { id: siguienteId(tablas.agenda_taller), ...copia(cita) };
    tablas.agenda_taller.push(nueva);
    return copia(nueva);
  },
  actualizarAgenda: async (id, cambios) => {
    const a = tablas.agenda_taller.find((x) => x.id === id);
    if (a) Object.assign(a, copia(cambios));
    return copia(a ?? null);
  },
};
