// Agenda del taller (RF-25, reglas 13.4): coordinación programa una unidad en una bahía y una hora.
// La capacidad es fija: tres bahías y el horario de config/taller.json. Nada se empalma.
import taller from '../config/taller.json' with { type: 'json' };
import { datos } from '../data/index.js';
import { ErrorApp } from '../utils/errores.js';
import { hoyFlota } from '../utils/fechas.js';

const minutos = (hora) => {
  const [h, m] = String(hora).split(':').map(Number);
  return h * 60 + m;
};
const fin = (cita) => minutos(cita.hora_inicio) + Number(cita.duracion_horas) * 60;
const seEmpalman = (a, b) => minutos(a.hora_inicio) < fin(b) && minutos(b.hora_inicio) < fin(a);

// Duración sugerida según el sistema de la alerta (config/taller.json).
export const duracionSugerida = (sistema) =>
  taller.duracion_horas[sistema] ?? taller.duracion_horas.general;

// Citas abiertas de un día, con lo que la vista necesita de la unidad (Taller de hoy y la agenda).
export async function agendaDelDia(fecha = hoyFlota()) {
  const citas = (await datos.listarAgenda({ fecha })).filter((c) => c.estado !== 'cancelada');
  return { fecha, horario: taller.horario, bahias: taller.bahias, citas };
}

// Cita abierta de una unidad (la más reciente programada), para el detalle y el seguimiento.
export async function citaAbierta(unidad_id) {
  const citas = await datos.listarAgenda({ unidad_id });
  return citas.filter((c) => c.estado === 'programada').at(-1) ?? null;
}

// ¿La orden abierta de la unidad ya venció? false: tiene orden vigente (o está en taller) y no se puede
// programar otra. null: no tiene orden. Una cita: es de un día pasado y se cancela al reprogramar.
// `programada` sin cita también cuenta como vencida (null), para que no se quede atorada.
export async function ordenVencida(unidad) {
  if (unidad.estado_mantenimiento === 'en_taller') return false;
  if (unidad.estado_mantenimiento !== 'programada') return null;
  const cita = await citaAbierta(unidad.id);
  if (!cita) return null;
  return cita.fecha_programada < hoyFlota() ? cita : false;
}

// Primer hueco del día en la bahía de la especialidad, después de `desde` (hora actual si es hoy).
export function primerHueco({ citas, bahia, duracion, desde = taller.horario.inicio * 60 }) {
  const ocupadas = citas.filter((c) => c.bahia === bahia);
  for (let inicio = desde; inicio + duracion * 60 <= taller.horario.fin * 60; inicio += 30) {
    const hora = `${String(Math.floor(inicio / 60)).padStart(2, '0')}:${String(inicio % 60).padStart(2, '0')}`;
    const prueba = { hora_inicio: hora, duracion_horas: duracion };
    if (!ocupadas.some((c) => seEmpalman(c, prueba))) return hora;
  }
  return null;
}

// Sugerencia para el formulario: la bahía de la especialidad y su primer hueco de hoy.
export async function sugerencia(sistema, ahora = new Date()) {
  const { citas } = await agendaDelDia();
  const duracion = duracionSugerida(sistema);
  const especialista = taller.bahias.find((b) => b.especialidad === sistema);
  const orden = especialista
    ? [especialista, ...taller.bahias.filter((b) => b !== especialista)]
    : taller.bahias;
  const hora = Number(
    ahora.toLocaleTimeString('en-GB', { timeZone: 'America/Mexico_City', hour: '2-digit' }),
  );
  const desde = Math.max(taller.horario.inicio, hora + 1) * 60;
  for (const b of orden) {
    const h = primerHueco({ citas, bahia: b.id, duracion, desde });
    if (h)
      return {
        bahia: b.id,
        hora_inicio: h,
        duracion_horas: duracion,
        especialista: b === especialista,
      };
  }
  return { bahia: null, hora_inicio: null, duracion_horas: duracion, especialista: false };
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Programa la unidad. Valida bahía, horario y empalmes, y deja la unidad en `programada`.
export async function programar(unidad, entrada = {}, numero_empleado = null) {
  // Una orden programada para un día que ya pasó (o sin cita) no bloquea: se vuelve a programar.
  const anterior = await ordenVencida(unidad);
  if (anterior === false) {
    throw new ErrorApp(409, `${unidad.id} ya tiene una orden de taller abierta.`);
  }
  const fecha = entrada.fecha || hoyFlota();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < hoyFlota()) {
    throw new ErrorApp(400, 'Elige hoy o un día posterior.');
  }
  const bahia = String(entrada.bahia ?? '');
  if (!taller.bahias.some((b) => b.id === bahia)) throw new ErrorApp(400, 'Elige una bahía.');
  if (!HORA.test(entrada.hora_inicio ?? '')) throw new ErrorApp(400, 'Elige la hora de entrada.');
  const duracion = Number(entrada.duracion_horas);
  if (!Number.isFinite(duracion) || duracion <= 0 || duracion > 10) {
    throw new ErrorApp(400, 'La duración debe ser de 1 a 10 horas.');
  }
  const cita = { hora_inicio: entrada.hora_inicio, duracion_horas: duracion };
  if (
    minutos(cita.hora_inicio) < taller.horario.inicio * 60 ||
    fin(cita) > taller.horario.fin * 60
  ) {
    throw new ErrorApp(
      400,
      `El taller trabaja de ${taller.horario.inicio}:00 a ${taller.horario.fin}:00. Ajusta la hora o la duración.`,
    );
  }
  const { citas } = await agendaDelDia(fecha);
  const choque = citas.find(
    (c) => c.bahia === bahia && c.estado === 'programada' && seEmpalman(c, cita),
  );
  if (choque) {
    throw new ErrorApp(
      409,
      `La bahía ${bahia} está ocupada por ${choque.unidad_id} a las ${choque.hora_inicio}. Elige otra hora o bahía.`,
    );
  }

  if (anterior) await datos.actualizarAgenda(anterior.id, { estado: 'cancelada' });
  const indicaciones = typeof entrada.indicaciones === 'string' ? entrada.indicaciones.trim() : '';
  const nueva = await datos.guardarAgenda({
    unidad_id: unidad.id,
    fecha_programada: fecha,
    bahia,
    hora_inicio: cita.hora_inicio,
    duracion_horas: duracion,
    indicaciones: indicaciones || null,
    programado_por: numero_empleado,
    estado: 'programada',
  });
  await datos.actualizarUnidad(unidad.id, { estado_mantenimiento: 'programada' });
  return nueva;
}

// Cierra la cita abierta (al liberar o si coordinación quita la orden).
export async function cerrarCita(unidad_id, estado = 'terminada') {
  const cita = await citaAbierta(unidad_id);
  if (cita) await datos.actualizarAgenda(cita.id, { estado });
}
