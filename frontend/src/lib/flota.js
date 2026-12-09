import { NOMBRE_DATO, REGLA } from './textos.js';

// "F-02" con guion que no se corta al final de una línea.
const id = (regla) => regla.replace('-', '\u2011');

// Lo que dice el motor, sin el detalle entre paréntesis ni el intervalo: cabe en una línea.
const corto = (texto) =>
  texto
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/ con intervalo de [\d,]+/, '')
    .trim();

// Motivo en una línea para la tabla: la regla de seguridad si decidió, si no el factor más pesado.
// El texto completo está en la vista de la unidad.
export function motivo(e) {
  if (e.regla_seguridad) {
    const sintoma = e.factores.find((f) => f.id === 'P-06');
    const sistema = e.sistema_principal ? `${e.sistema_principal}` : '';
    return `${id(e.regla_seguridad)}: ${sintoma ? `${sistema}, ${corto(sintoma.descripcion.replace('Síntoma reportado: ', ''))}` : REGLA[e.regla_seguridad]}`;
  }
  const principal = [...e.factores].sort((a, b) => b.puntos - a.puntos)[0];
  const pisos = e.reglas_piso_aplicadas.length
    ? ` (${e.reglas_piso_aplicadas.map(id).join(', ')})`
    : '';
  if (principal) return `${corto(principal.descripcion)}${pisos}`;
  if (pisos) {
    const texto = e.reglas_piso_aplicadas.map((r) => REGLA[r]).join(', ');
    return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}${pisos}`;
  }
  return 'Sin señales de riesgo';
}

// "Nivel de aceite y temperatura de operación"
export function listaFaltantes(faltantes) {
  const nombres = faltantes.map((f, i) => {
    const n = NOMBRE_DATO[f] ?? f;
    return i === 0 ? n : n.charAt(0).toLowerCase() + n.slice(1);
  });
  if (nombres.length <= 1) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
}

// Pide atención: rojo, amarillo, o verde con confianza baja (la tabla de inicio de coordinación).
export const requiereAtencion = (item) =>
  item.evaluacion.nivel !== 'verde' || item.evaluacion.confianza === 'baja';

// Hora local corta: "12:30" → "12:30"; Date ISO → "11:40".
export const horaCorta = (iso) =>
  new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });

export const fechaCorta = (iso) => {
  const d = new Date(iso);
  const hoy = new Date();
  const ayer = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === hoy.toDateString()) return `Hoy ${horaCorta(iso)}`;
  if (d.toDateString() === ayer.toDateString()) return `Ayer ${horaCorta(iso)}`;
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
};

// Hora de fin de una cita: "10:00" + 3 h → "13:00".
export function horaFin(inicio, horas) {
  const [h, m] = inicio.split(':').map(Number);
  const total = h * 60 + m + Number(horas) * 60;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
