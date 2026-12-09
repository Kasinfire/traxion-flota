// Escribe supabase/seed.sql a partir de src/data/semilla.js, para no repetir los datos de prueba.
// Uso: npm run seed
import { writeFileSync } from 'node:fs';
import {
  CODIGOS_FALLA,
  EMPLEADOS,
  REPORTES,
  RUTAS,
  UNIDAD_CODIGOS,
  UNIDADES,
} from '../src/data/semilla.js';

const valor = (v) => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'object') return `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb`;
  return `'${String(v).replaceAll("'", "''")}'`;
};

function insertar(tabla, filas, columnas) {
  const valores = filas
    .map((f) => `  (${columnas.map((c) => valor(f[c])).join(', ')})`)
    .join(',\n');
  return `insert into ${tabla} (${columnas.join(', ')}) values\n${valores};\n`;
}

const unidades = UNIDADES.map((u) => ({ ...u, cubre_ruta_de: null }));
const sql = [
  '-- Generado por backend/scripts/generar_seed.js desde backend/src/data/semilla.js. No lo edites a mano.',
  '-- Córrelo en el SQL Editor de Supabase después de schema.sql. Borra los datos anteriores.',
  'truncate servicios, agenda_taller, evaluaciones, reportes, unidad_codigos, unidades, empleados, codigos_falla, rutas restart identity cascade;\n',
  insertar('rutas', RUTAS, ['id', 'nombre', 'condicion']),
  insertar('codigos_falla', CODIGOS_FALLA, ['codigo', 'sistema', 'descripcion', 'gravedad']),
  insertar('unidades', unidades, [
    'id',
    'tipo_unidad',
    'marca',
    'modelo',
    'anio',
    'km_totales',
    'km_desde_servicio',
    'intervalo_servicio_km',
    'fecha_ultimo_servicio',
    'fecha_lectura_codigos',
    'eventos_bruscos_100km',
    'ruta_id',
    'estado_mantenimiento',
    'cubre_ruta_de',
    'datos_extra',
  ]),
  insertar('unidad_codigos', UNIDAD_CODIGOS, ['unidad_id', 'codigo', 'fecha_detectado', 'activo']),
  insertar('empleados', EMPLEADOS, ['numero_empleado', 'nombre', 'rol']),
  insertar('reportes', REPORTES, [
    'unidad_id',
    'numero_empleado',
    'canal',
    'texto_original',
    'datos_extraidos',
    'conversacion',
    'fecha',
  ]),
].join('\n');

writeFileSync(new URL('../../supabase/seed.sql', import.meta.url), sql);
console.log('supabase/seed.sql listo');
