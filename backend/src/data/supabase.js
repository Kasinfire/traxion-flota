// Base real en Supabase (FUENTE_DATOS=supabase). Misma interfaz que data/memoria.js.
// Antes de usarla, corre supabase/schema.sql y supabase/seed.sql en el SQL Editor.
import { supabase } from '../config/supabase.js';
import { ErrorApp } from '../utils/errores.js';
import { porSistema } from '../rules/costos.js';

const CAMPOS_UNIDAD = '*, ruta:rutas(*), codigos:unidad_codigos(codigo, activo, fecha_detectado)';

async function consulta(promesa) {
  const { data, error } = await promesa;
  if (error) throw new ErrorApp(500, 'No se pudo leer la base de datos.', error.message);
  return data;
}

// Todos los reportes de cada unidad, del más nuevo al más viejo. Sin la conversación completa:
// pesa mucho y ninguna pantalla de la flota la usa.
async function reportesPorUnidad(ids) {
  const reportes = await consulta(
    supabase
      .from('reportes')
      .select('id, unidad_id, numero_empleado, canal, texto_original, datos_extraidos, fecha')
      .in('unidad_id', ids)
      .order('fecha', { ascending: false }),
  );
  const porUnidad = {};
  for (const r of reportes) (porUnidad[r.unidad_id] ??= []).push(r);
  return porUnidad;
}

const conReportes = (u, reportes, servicio) => ({
  ...u,
  reportes: reportes ?? [],
  ultimo_reporte: reportes?.[0] ?? null,
  ultimo_servicio: servicio ?? null,
});

async function ultimosServicios(ids) {
  const servicios = await consulta(
    supabase
      .from('servicios')
      .select('*')
      .in('unidad_id', ids)
      .order('fecha', { ascending: false }),
  );
  const porUnidad = {};
  for (const s of servicios) porUnidad[s.unidad_id] ??= s;
  return porUnidad;
}

export const supabaseDatos = {
  listarUnidades: async () => {
    const unidades = await consulta(supabase.from('unidades').select(CAMPOS_UNIDAD).order('id'));
    const ids = unidades.map((u) => u.id);
    const [reportes, servicios] = await Promise.all([
      reportesPorUnidad(ids),
      ultimosServicios(ids),
    ]);
    return unidades.map((u) => conReportes(u, reportes[u.id], servicios[u.id]));
  },
  obtenerUnidad: async (id) => {
    const [u] = await consulta(supabase.from('unidades').select(CAMPOS_UNIDAD).eq('id', id));
    if (!u) return null;
    const [reportes, servicios] = await Promise.all([
      reportesPorUnidad([id]),
      ultimosServicios([id]),
    ]);
    return conReportes(u, reportes[id], servicios[id]);
  },
  catalogos: async () => ({
    codigos_falla: await consulta(supabase.from('codigos_falla').select('*')),
    rutas: await consulta(supabase.from('rutas').select('*')),
    costos: porSistema(await consulta(supabase.from('costos_sistema').select('*'))),
  }),
  buscarEmpleado: async (numero) => {
    const [e] = await consulta(
      supabase
        .from('empleados')
        .select('numero_empleado, nombre, rol')
        .eq('numero_empleado', String(numero)),
    );
    return e ?? null;
  },
  // Quien atiende los reportes en coordinación (la pantalla del operador dice su nombre).
  buscarCoordinacion: async () => {
    const [e] = await consulta(
      supabase
        .from('empleados')
        .select('numero_empleado, nombre, rol')
        .eq('rol', 'coordinacion')
        .order('numero_empleado')
        .limit(1),
    );
    return e ?? null;
  },
  actualizarUnidad: async (id, cambios) => {
    await consulta(supabase.from('unidades').update(cambios).eq('id', id));
    return supabaseDatos.obtenerUnidad(id);
  },
  guardarReporte: async (reporte) => {
    const [r] = await consulta(supabase.from('reportes').insert(reporte).select());
    return r;
  },
  guardarEvaluacion: async (evaluacion) => {
    const [e] = await consulta(supabase.from('evaluaciones').insert(evaluacion).select());
    return e;
  },
  guardarServicio: async (servicio) => {
    const [s] = await consulta(supabase.from('servicios').insert(servicio).select());
    return s;
  },
  actualizarServicio: async (id, cambios) => {
    const [s] = await consulta(supabase.from('servicios').update(cambios).eq('id', id).select());
    return s ?? null;
  },
  desactivarCodigos: async (unidad_id) => {
    await consulta(
      supabase.from('unidad_codigos').update({ activo: false }).eq('unidad_id', unidad_id),
    );
  },
  agregarCodigo: async (unidad_id, codigo, fecha_detectado) => {
    const [ya] = await consulta(
      supabase.from('unidad_codigos').select('*').match({ unidad_id, codigo, activo: true }),
    );
    if (ya) return ya;
    const [c] = await consulta(
      supabase.from('unidad_codigos').insert({ unidad_id, codigo, fecha_detectado }).select(),
    );
    return c;
  },
  listarAgenda: async ({ fecha, unidad_id } = {}) => {
    let q = supabase.from('agenda_taller').select('*');
    if (fecha) q = q.eq('fecha_programada', fecha);
    if (unidad_id) q = q.eq('unidad_id', unidad_id);
    return consulta(q.order('fecha_programada').order('hora_inicio'));
  },
  guardarAgenda: async (cita) => {
    const [a] = await consulta(supabase.from('agenda_taller').insert(cita).select());
    return a;
  },
  actualizarAgenda: async (id, cambios) => {
    const [a] = await consulta(
      supabase.from('agenda_taller').update(cambios).eq('id', id).select(),
    );
    return a ?? null;
  },
};
