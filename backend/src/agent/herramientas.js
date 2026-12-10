// Las dos herramientas del agente: obtener_unidad(unidad_id) y evaluar_unidad(unidad_id, datos_reporte).
// No calculan nada: usan lo que ya existe (services/ y rules/). Gemini nunca decide el riesgo.
import { datos } from '../data/index.js';
import { DATOS_EXTRA, SISTEMAS } from '../rules/config.js';
import { buscarCodigo, limpiarDatosExtraidos } from '../rules/validacion.js';
import { ajustarCategoria } from './categorias.js';
import { evaluarReporte } from '../services/evaluaciones.service.js';
import { obtenerDetalle } from '../services/unidades.service.js';
import { ErrorApp } from '../utils/errores.js';

const CAMPOS_EXTRA = [...new Set(Object.values(DATOS_EXTRA).flat())];
const AVISO_OPERADOR = {
  inmediata: 'Por seguridad, no salgas a ruta hasta que coordinación te confirme.',
  alta: 'No salgas a ruta de sierra ni carga pesada. Coordinación te dirá qué unidad usar.',
  media: 'Reporte enviado. Coordinación decide si la unidad sale.',
  baja: 'Reporte enviado. Coordinación decide si la unidad sale.',
};

// Declaraciones para la Interactions API (tools: [{ type: 'function', ... }]).
export const HERRAMIENTAS = [
  {
    type: 'function',
    name: 'obtener_unidad',
    description:
      'Datos de la unidad: ruta, kilometraje, códigos de falla activos y datos que ya tiene registrados.',
    parameters: {
      type: 'object',
      properties: { unidad_id: { type: 'string', description: 'Por ejemplo U-07' } },
      required: ['unidad_id'],
    },
  },
  {
    type: 'function',
    name: 'evaluar_unidad',
    description:
      'Manda el reporte del operador al motor de reglas, que decide nivel, acción y urgencia. Llámala solo después de que el operador confirme, o de inmediato si marcó una señal de peligro.',
    parameters: {
      type: 'object',
      properties: {
        unidad_id: { type: 'string' },
        datos_reporte: {
          type: 'object',
          properties: {
            categoria: {
              type: 'string',
              description: 'Texto exacto de la opción del menú de sistemas que eligió el operador',
            },
            sistema: { type: 'string', enum: SISTEMAS, description: 'Omítelo si no se sabe' },
            sintoma: { type: 'string', description: 'Lo que notó el operador, en sus palabras' },
            codigo: { type: 'string', description: 'Código exacto si lo dijo, por ejemplo C1201' },
            falla_en_tablero: {
              type: 'boolean',
              description: 'El tablero marca falla de ese sistema aunque no sepa el código',
            },
            senal_peligro: {
              type: 'boolean',
              description: 'Eligió una señal de peligro inmediato',
            },
            datos_extra: {
              type: 'object',
              description: 'Datos extra del sistema. Omite los que respondió "No sé".',
              properties: Object.fromEntries(CAMPOS_EXTRA.map((c) => [c, { type: 'string' }])),
            },
            no_sabe: {
              type: 'array',
              items: { type: 'string' },
              description: 'Campos que respondió "No sé" y no están en datos_extra, por ejemplo sistema',
            },
          },
        },
      },
      required: ['unidad_id', 'datos_reporte'],
    },
  },
];

// Los campos que entiende el motor (rules/riesgo.js) más la categoría que eligió el operador, que
// se guarda con el reporte para que coordinación vea lo mismo. en_ruta no se guarda.
export function aReporte(datosReporte = {}, textoOriginal = '') {
  const d = datosReporte ?? {};
  const reporte = { texto_original: textoOriginal };
  if (typeof d.categoria === 'string' && d.categoria.trim()) reporte.categoria = d.categoria.trim();
  if (typeof d.sistema === 'string' && d.sistema) reporte.sistema = d.sistema;
  if (typeof d.sintoma === 'string' && d.sintoma.trim()) reporte.sintoma = d.sintoma.trim();
  if (typeof d.codigo === 'string' && d.codigo.trim()) reporte.codigo = d.codigo.trim().toUpperCase();
  if (d.falla_en_tablero === true && reporte.sistema) reporte.falla_en_tablero = true;
  if (d.senal_peligro === true) reporte.senal_peligro = true;
  const extra = Object.fromEntries(
    Object.entries(d.datos_extra ?? {}).filter(
      ([campo, valor]) => CAMPOS_EXTRA.includes(campo) && valor !== '' && valor !== undefined,
    ),
  );
  if (Object.keys(extra).length) reporte.datos_extra = extra;
  const noSabe = Array.isArray(d.no_sabe) ? d.no_sabe.filter((c) => typeof c === 'string') : [];
  if (noSabe.length) reporte.no_sabe = [...new Set(noSabe)];
  return reporte;
}

// Lo que Gemini necesita saber de la unidad. Sin el nivel actual, para que no lo adelante.
async function obtenerUnidad(unidadId) {
  const u = await obtenerDetalle(unidadId);
  const { codigos_falla } = await datos.catalogos();
  return {
    id: u.id,
    tipo_unidad: u.tipo_unidad,
    marca: u.marca,
    modelo: u.modelo,
    anio: u.anio,
    ruta: u.ruta ? { nombre: u.ruta.nombre, condicion: u.ruta.condicion } : null,
    km_desde_servicio: u.km_desde_servicio,
    tiene_lectura_de_codigos: Boolean(u.fecha_lectura_codigos),
    codigos_activos: (u.codigos ?? [])
      .filter((c) => c.activo)
      .map((c) => ({
        codigo: c.codigo,
        sistema: buscarCodigo(c.codigo, { codigos_falla })?.sistema ?? null,
      })),
    datos_extra: u.datos_extra ?? {},
    datos_extra_por_sistema: DATOS_EXTRA,
  };
}

// Lo que Gemini usa para explicar. El objeto completo del motor va a la pantalla.
const paraExplicar = (r) => ({
  nivel: r.nivel,
  accion: r.accion,
  urgencia: r.urgencia,
  urgencia_nivel: r.urgencia_nivel,
  sistema_principal: r.sistema_principal,
  hay_regla_de_seguridad: Boolean(r.regla_seguridad),
  faltantes: r.faltantes,
  confianza: r.confianza,
  supuestos: r.supuestos,
  aviso_operador: AVISO_OPERADOR[r.urgencia_nivel],
});

// Evalúa una sola vez por turno: si Gemini la llama de nuevo, regresa lo mismo sin guardar otro reporte.
export async function evaluarDatos(datosReporte, ctx) {
  if (ctx.resultado) return { ok: true, resultado: ctx.resultado };
  const { datos: limpios, descartados } = limpiarDatosExtraidos(
    ajustarCategoria({
      ...(ctx.categoriaPrevia && { categoria: ctx.categoriaPrevia }),
      ...datosReporte,
    }),
    await datos.catalogos(),
  );
  if (descartados.length) return { ok: false, descartados };
  const resultado = await evaluarReporte({
    unidad_id: ctx.unidadId,
    reporte: aReporte(limpios, ctx.textoOriginal),
    canal: 'chat',
    conversacion: ctx.mensajes,
    numero_empleado: ctx.numeroEmpleado,
  });
  ctx.resultado = resultado;
  ctx.datosEvaluados = limpios;
  return { ok: true, resultado };
}

// Ejecuta una llamada de Gemini y regresa el paso function_result para mandárselo de vuelta.
// La unidad siempre es la de la petición: Gemini no puede evaluar otra.
export async function ejecutarHerramienta(llamada, ctx) {
  const responder = (contenido, esError = false) => ({
    type: 'function_result',
    call_id: llamada.id,
    name: llamada.name,
    result: JSON.stringify(contenido),
    ...(esError && { is_error: true }),
  });
  try {
    if (llamada.name === 'obtener_unidad') return responder(await obtenerUnidad(ctx.unidadId));
    if (llamada.name === 'evaluar_unidad') {
      const r = await evaluarDatos(llamada.arguments?.datos_reporte, ctx);
      if (!r.ok) {
        return responder(
          {
            error: 'Datos fuera de catálogo. Vuelve a preguntar solo estos campos.',
            descartados: r.descartados,
          },
          true,
        );
      }
      return responder(paraExplicar(r.resultado));
    }
    return responder({ error: `La herramienta ${llamada.name} no existe.` }, true);
  } catch (err) {
    // Un dato que el motor rechaza (400) se le regresa a Gemini para que pregunte de nuevo.
    if (err instanceof ErrorApp && err.status < 500) return responder({ error: err.message }, true);
    throw err;
  }
}
