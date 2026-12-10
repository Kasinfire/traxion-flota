// Flota, detalle, corrección de datos y estado de seguimiento. La evaluación sale del motor.
import { datos } from '../data/index.js';
import { desgloseCosto } from '../rules/costos.js';
import { candidatasReasignacion } from '../rules/reasignacion.js';
import { evaluarUnidad, reporteGuardado, reportesPendientes } from '../rules/riesgo.js';
import { DATOS_EXTRA } from '../rules/config.js';
import { buscarCodigo, validarUnidad } from '../rules/validacion.js';
import { ErrorApp } from '../utils/errores.js';
import { hoyFlota } from '../utils/fechas.js';
import { cerrarCita, citaAbierta, ordenVencida, sugerencia } from './agenda.service.js';
import { servicioActual } from './taller.service.js';
import {
  evaluacionActual,
  evaluarFlota,
  evaluarPorSistema,
  evaluarTodas,
} from './evaluaciones.service.js';

// `estado` acepta uno o varios separados por coma, por ejemplo 'programada,en_taller' para el taller.
export async function listarFlota({ estado } = {}) {
  const flota = evaluarFlota(await datos.listarUnidades(), await datos.catalogos());
  if (!estado) return flota;
  const estados = String(estado).split(',');
  return flota.filter((u) => estados.includes(u.estado_mantenimiento));
}

export async function buscarUnidad(id) {
  return buscar(id);
}

async function buscar(id) {
  const unidad = await datos.obtenerUnidad(id);
  if (!unidad) throw new ErrorApp(404, `No encontramos la unidad ${id}.`);
  return unidad;
}

// Reasignación de ruta (reglas 13.2). Si otra unidad ya la cubre, lo dice en lugar de sugerir.
export async function reasignacionDe(unidad, evaluacion) {
  const unidades = await datos.listarUnidades();
  const cubierta = unidades.find((u) => u.cubre_ruta_de === unidad.id);
  if (cubierta) return { aplica: false, cubierta_por: cubierta.id, candidatas: [], sugerida: null };
  const catalogos = await datos.catalogos();
  return candidatasReasignacion(
    { unidad, evaluacion },
    evaluarTodas(unidades, catalogos),
    catalogos,
  );
}

// Nombre del técnico que envió el resultado, para que coordinación sepa con quién confirmarlo.
async function conTecnico(servicio) {
  if (!servicio?.numero_empleado) return servicio;
  const empleado = await datos.buscarEmpleado(servicio.numero_empleado);
  return { ...servicio, tecnico: empleado?.nombre ?? null };
}

// Si coordinación regresó el último resultado al taller, el técnico ve por qué (reglas 13.3).
function devolucionDe(unidad) {
  const s = unidad.ultimo_servicio;
  if (!s?.devuelto_en || !['programada', 'en_taller'].includes(unidad.estado_mantenimiento))
    return null;
  return { comentario: s.comentario_devolucion, fecha: s.devuelto_en };
}

// Historial de reportes del operador con su estado. Pendiente: posterior al último servicio.
// Mientras la base no guarde qué reporte resolvió cada servicio, un servicio cierra los anteriores.
// Cada reporte lleva su gravedad (el motor con ese reporte) y el nombre de quien lo hizo.
async function historialReportes(unidad, catalogos) {
  const pendientes = new Set(reportesPendientes(unidad).map((r) => r.id));
  const reportes = unidad.reportes ?? [];
  const numeros = [...new Set(reportes.map((r) => r.numero_empleado).filter(Boolean))];
  const nombres = Object.fromEntries(
    await Promise.all(
      numeros.map(async (n) => [n, (await datos.buscarEmpleado(n))?.nombre ?? null]),
    ),
  );
  return reportes.map((r) => {
    const copia = {
      ...r,
      estado: pendientes.has(r.id) ? 'pendiente' : 'resuelto',
      nivel: evaluarUnidad(unidad, reporteGuardado(r), catalogos).nivel,
      operador_nombre: nombres[r.numero_empleado] ?? null,
    };
    delete copia.conversacion; // la conversación completa no viaja al frontend
    return copia;
  });
}

// Detalle para la vista de unidad y para la herramienta obtener_unidad del agente.
export async function obtenerDetalle(id) {
  const unidad = await buscar(id);
  const evaluacion = await evaluacionActual(unidad);
  const { codigos_falla, rutas, costos } = await datos.catalogos();
  const cita = await citaAbierta(id);
  // Una orden de un día que ya pasó (o sin cita) se puede volver a programar.
  const reprogramar =
    (await ordenVencida(unidad)) !== false && unidad.estado_mantenimiento === 'programada';
  const enOrden = ['programada', 'en_taller'].includes(unidad.estado_mantenimiento) && !reprogramar;
  return {
    ...unidad,
    reportes: await historialReportes(unidad, { codigos_falla, rutas }),
    sistemas_evaluados: evaluarPorSistema(unidad, { codigos_falla, rutas }),
    servicio_actual: await conTecnico(servicioActual(unidad)),
    devolucion: devolucionDe(unidad),
    cita: enOrden ? cita : null,
    orden_vencida: reprogramar ? (cita ?? { fecha_programada: null }) : null,
    sugerencia_taller:
      !enOrden && evaluacion.nivel !== 'verde'
        ? await sugerencia(evaluacion.sistema_principal)
        : null,
    evaluacion,
    costo: desgloseCosto(evaluacion, costos),
    reasignacion: await reasignacionDe(unidad, evaluacion),
    catalogos: { codigos_falla, rutas },
  };
}

// Pantalla "Mis reportes" del operador (wireframe 5). Todo sale de la base: reportes, nivel del
// motor, estado de la unidad y quién está en coordinación. El reporte actual es el pendiente más
// nuevo. `paso`: 0 enviado, 1 coordinación lo vio, 2 en taller, 3 atendido.
const NOMBRE_SISTEMA = {
  frenos: 'Frenos',
  motor: 'Motor',
  direccion: 'Dirección',
  llantas: 'Llantas',
  electrico: 'Eléctrico',
};
const PASO_POR_ESTADO = { pendiente: 1, programada: 2, en_taller: 2 };
const ESTADO_POR_PASO = ['enviado', 'en_revision', 'en_taller'];
const AVISO_OPERADOR = {
  inmediata: 'Por seguridad no salgas a ruta con ella.',
  alta: 'No salgas a ruta de sierra ni de carga pesada con ella.',
  media: 'Coordinación decide si la unidad sale.',
  baja: 'Por ahora puede seguir operando.',
};

function mensajeOperador(unidad, paso, coordinadora, evaluacion) {
  const quien = coordinadora ?? 'Coordinación';
  if (paso === 0) return `Tu reporte ya llegó a coordinación. ${quien} lo va a revisar.`;
  const aviso = AVISO_OPERADOR[evaluacion.urgencia_nivel] ?? AVISO_OPERADOR.media;
  if (unidad.estado_mantenimiento === 'en_taller')
    return `La ${unidad.id} está en el taller. ${aviso}`;
  if (unidad.estado_mantenimiento === 'programada') {
    return `${quien} programó la ${unidad.id} en el taller. ${aviso}`;
  }
  return `${quien} revisó tu reporte. ${aviso}`;
}

export async function historialOperador(id) {
  const unidad = await buscar(id);
  const catalogos = await datos.catalogos();
  const reportes = await historialReportes(unidad, catalogos);
  const coordinacion = await datos.buscarCoordinacion();
  const coordinadora = coordinacion?.nombre?.split(' ')[0] ?? null;
  const evaluacion = await evaluacionActual(unidad);

  const paso = PASO_POR_ESTADO[unidad.estado_mantenimiento] ?? 0;
  const forma = (r) => ({
    id: r.id,
    unidad_id: r.unidad_id,
    fecha: r.fecha,
    operador: { nombre: r.operador_nombre ?? 'Operador', numero: r.numero_empleado },
    // En el chat, texto_original son las respuestas del operador una tras otra: el síntoma se lee mejor.
    texto:
      (r.canal === 'chat' ? r.datos_extraidos?.sintoma : null) ||
      r.texto_original ||
      r.datos_extraidos?.sintoma ||
      'Reporte sin texto',
    sistema: NOMBRE_SISTEMA[r.datos_extraidos?.sistema] ?? 'Sin sistema',
    nivel: r.nivel,
    estado: r.estado === 'pendiente' ? ESTADO_POR_PASO[paso] : 'atendido',
    fecha_estado: r.estado === 'pendiente' ? null : unidad.fecha_ultimo_servicio,
  });

  const [primero, ...resto] = reportes;
  const actual =
    primero?.estado === 'pendiente'
      ? {
          ...forma(primero),
          paso,
          mensaje: mensajeOperador(unidad, paso, coordinadora, evaluacion),
          pendientes:
            evaluacion.nivel === 'verde'
              ? []
              : [
                  {
                    texto: 'Programar la revisión en el taller',
                    responsable: coordinadora ?? 'Coordinación',
                    hecho: paso >= 2,
                  },
                  {
                    texto: `Revisión de ${(NOMBRE_SISTEMA[evaluacion.sistema_principal] ?? 'la unidad').toLowerCase()}`,
                    responsable: 'Taller',
                    hecho: Boolean(servicioActual(unidad)),
                  },
                  {
                    texto: 'Liberar la unidad',
                    responsable: coordinadora ?? 'Coordinación',
                    hecho: false,
                  },
                ],
        }
      : null;
  const cita = ['programada', 'en_taller'].includes(unidad.estado_mantenimiento)
    ? await citaAbierta(id)
    : null;
  return {
    coordinadora: coordinadora ?? 'Coordinación',
    // Resumen de la unidad para la columna derecha de la pantalla (datos de la base).
    unidad: {
      id: unidad.id,
      tipo_unidad: unidad.tipo_unidad,
      marca: unidad.marca,
      modelo: unidad.modelo,
      ruta: unidad.ruta ? { nombre: unidad.ruta.nombre, condicion: unidad.ruta.condicion } : null,
      estado_mantenimiento: unidad.estado_mantenimiento,
      km_desde_servicio: unidad.km_desde_servicio,
      intervalo_servicio_km: unidad.intervalo_servicio_km,
      fecha_ultimo_servicio: unidad.fecha_ultimo_servicio,
      cita: cita
        ? {
            fecha: cita.fecha_programada,
            hora: cita.hora_inicio,
            bahia: cita.bahia,
          }
        : null,
    },
    actual,
    anteriores: (actual ? resto : reportes).map(forma),
  };
}

// Tarjeta editable (RF-28). Vacío es null, nunca 0. Valida con las reglas V-01 a V-05 y reevalúa.
const CAMPOS_NUMERO = [
  'km_desde_servicio',
  'intervalo_servicio_km',
  'eventos_bruscos_100km',
  'anio',
];
const CAMPOS_TEXTO = ['ruta_id', 'fecha_lectura_codigos'];

export async function actualizarDatos(id, entrada = {}) {
  const unidad = await buscar(id);
  const cambios = {};
  for (const campo of CAMPOS_NUMERO) {
    if (!(campo in entrada)) continue;
    const v = entrada[campo];
    const n = v === '' || v === null ? null : Number(String(v).replaceAll(',', ''));
    if (n !== null && !Number.isFinite(n)) throw new ErrorApp(400, `"${v}" no es un número.`);
    cambios[campo] = n;
  }
  for (const campo of CAMPOS_TEXTO) {
    if (campo in entrada) cambios[campo] = entrada[campo] || null;
  }

  // Datos extra por sistema (reglas 5.2). Vacío es "todavía no se sabe" y se guarda como null.
  if (entrada.datos_extra && typeof entrada.datos_extra === 'object') {
    const permitidos = Object.values(DATOS_EXTRA).flat();
    const extra = { ...(unidad.datos_extra ?? {}) };
    for (const [campo, v] of Object.entries(entrada.datos_extra)) {
      if (!permitidos.includes(campo))
        throw new ErrorApp(400, `"${campo}" no es un dato de la unidad.`);
      extra[campo] = typeof v === 'string' && v.trim() ? v.trim() : null;
    }
    cambios.datos_extra = extra;
  }

  const catalogos = await datos.catalogos();
  // Código exacto de la falla: entra al catálogo de la unidad como código activo.
  let codigo = null;
  if (typeof entrada.codigo === 'string' && entrada.codigo.trim()) {
    codigo = buscarCodigo(entrada.codigo, catalogos);
    if (!codigo) {
      throw new ErrorApp(
        400,
        `No encontramos el código ${entrada.codigo.trim().toUpperCase()} en el catálogo.`,
      );
    }
  }

  const { rutas } = catalogos;
  if (cambios.ruta_id && !rutas.some((r) => r.id === cambios.ruta_id)) {
    throw new ErrorApp(400, 'Esa ruta no existe.');
  }
  const ruta =
    'ruta_id' in cambios ? (rutas.find((r) => r.id === cambios.ruta_id) ?? null) : unidad.ruta;
  validarUnidad({ ...unidad, ...cambios, ruta });

  if (Object.keys(cambios).length) await datos.actualizarUnidad(id, cambios);
  if (codigo) await datos.agregarCodigo(id, codigo.codigo, hoyFlota());
  return obtenerDetalle(id);
}

// Estado de seguimiento (RF-30). Cambiar el estado no borra la alerta.
// `liberada` necesita confirmar el servicio (reglas 13.3) y todavía no está.
const ESTADOS = ['sin_accion', 'pendiente', 'programada', 'en_taller'];

export async function cambiarEstado(id, estado) {
  if (!ESTADOS.includes(estado)) {
    throw new ErrorApp(400, `El estado "${estado}" no es válido. Usa: ${ESTADOS.join(', ')}.`);
  }
  const unidad = await buscar(id);
  if (estado === 'en_taller' && unidad.estado_mantenimiento !== 'programada') {
    throw new ErrorApp(409, `Programa ${id} en el taller antes de marcarla en taller.`);
  }
  // Quitar la orden (volver a sin acción o pendiente) libera su lugar en la agenda.
  if (['sin_accion', 'pendiente'].includes(estado)) await cerrarCita(id, 'cancelada');
  await datos.actualizarUnidad(id, { estado_mantenimiento: estado });
  return obtenerDetalle(id);
}

// Liberar (reglas 13.3): coordinación confirma el servicio. La unidad queda con km_desde_servicio en 0,
// el servicio de hoy, sus códigos inactivos y una evaluación nueva. El reporte anterior deja de pesar.
export async function liberar(id) {
  const unidad = await buscar(id);
  if (unidad.estado_mantenimiento !== 'en_taller') {
    throw new ErrorApp(
      409,
      `${id} no está en taller. Solo se libera una unidad que pasó por el taller.`,
    );
  }
  await datos.desactivarCodigos(id);
  await datos.actualizarUnidad(id, {
    km_desde_servicio: 0,
    fecha_ultimo_servicio: hoyFlota(),
    fecha_lectura_codigos: hoyFlota(),
    estado_mantenimiento: 'liberada',
  });
  await cerrarCita(id, 'terminada');
  return obtenerDetalle(id);
}

// Regresar al taller (reglas 13.3): el resultado no le cuadra a coordinación. El técnico lo ve con
// el comentario y puede enviar uno nuevo.
export async function regresarAlTaller(id, comentario) {
  const unidad = await buscar(id);
  const servicio = servicioActual(unidad);
  if (!servicio) throw new ErrorApp(409, `${id} no tiene un resultado del taller por revisar.`);
  const texto = typeof comentario === 'string' ? comentario.trim() : '';
  if (!texto) throw new ErrorApp(400, 'Escribe qué falta para que el taller lo revise.');
  await datos.actualizarServicio(servicio.id, {
    devuelto_en: new Date().toISOString(),
    comentario_devolucion: texto,
  });
  await datos.actualizarUnidad(id, { estado_mantenimiento: 'en_taller' });
  return obtenerDetalle(id);
}
