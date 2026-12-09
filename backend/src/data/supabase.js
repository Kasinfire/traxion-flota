// Base real en Supabase (FUENTE_DATOS=supabase). Misma interfaz que data/memoria.js.
// Antes de usarla, corre supabase/schema.sql y supabase/seed.sql en el SQL Editor.
import { supabase } from '../config/supabase.js';
import { ErrorApp } from '../utils/errores.js';

const CAMPOS_UNIDAD = '*, ruta:rutas(*), codigos:unidad_codigos(codigo, activo, fecha_detectado)';

async function consulta(promesa) {
  const { data, error } = await promesa;
  if (error) throw new ErrorApp(500, 'No se pudo leer la base de datos.', error.message);
  return data;
}

async function ultimosReportes(ids) {
  const reportes = await consulta(
    supabase.from('reportes').select('*').in('unidad_id', ids).order('fecha', { ascending: false }),
  );
  const porUnidad = {};
  for (const r of reportes) porUnidad[r.unidad_id] ??= r;
  return porUnidad;
}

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
    const [reportes, servicios] = await Promise.all([ultimosReportes(ids), ultimosServicios(ids)]);
    return unidades.map((u) => ({
      ...u,
      ultimo_reporte: reportes[u.id] ?? null,
      ultimo_servicio: servicios[u.id] ?? null,
    }));
  },
  obtenerUnidad: async (id) => {
    const [u] = await consulta(supabase.from('unidades').select(CAMPOS_UNIDAD).eq('id', id));
    if (!u) return null;
    const [reportes, servicios] = await Promise.all([
      ultimosReportes([id]),
      ultimosServicios([id]),
    ]);
    return { ...u, ultimo_reporte: reportes[id] ?? null, ultimo_servicio: servicios[id] ?? null };
  },
  catalogos: async () => ({
    codigos_falla: await consulta(supabase.from('codigos_falla').select('*')),
    rutas: await consulta(supabase.from('rutas').select('*')),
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
};
