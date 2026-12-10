// Explicación sin LLM a partir del objeto del motor (reglas 10). Función pura: también la usa evaluaciones.
// Se usa cuando Gemini tarda más de 10 s, falla o responde 429 (origen_explicacion: "plantilla").
// Es para el operador (reglas 10.2): sin puntaje ni códigos de reglas, y nunca dice "puedes salir".
import { NOMBRE_SISTEMA } from '../rules/config.js';

// Faltantes del motor (reglas 5) en palabras del operador.
const DATO = {
  km_desde_servicio: 'los kilómetros desde el último servicio',
  condicion_ruta: 'la ruta asignada',
  codigos_activos: 'la lectura de códigos de falla',
  codigo_exacto: 'el código exacto de la falla',
  fecha_cambio_balatas: 'el último cambio de balatas',
  nivel_aceite: 'el nivel de aceite',
  temperatura_operacion: 'la temperatura del motor',
  fecha_alineacion: 'la última alineación',
  presion_llantas: 'la presión de las llantas',
  profundidad_dibujo: 'el dibujo de las llantas',
  antiguedad_bateria: 'la antigüedad de la batería',
  sistema: 'qué sistema tiene la falla',
};

const QUE_HACER = {
  inmediata: 'Por seguridad, la unidad necesita inspección antes de volver a ruta.',
  alta: 'La unidad necesita atención en las próximas 24 a 48 horas y no debe ir a rutas de sierra ni de carga pesada.',
  media: 'La unidad necesita una revisión en los próximos 7 días.',
  baja: 'No encontramos nada urgente; la revisión puede esperar a su siguiente servicio programado.',
};

const nombre = (sistema) => NOMBRE_SISTEMA[sistema]?.toLowerCase() ?? 'la unidad';

const POR_QUE_SEGURIDAD = {
  'S-01': (s) => `Hay un código de falla crítico en ${nombre(s)}.`,
  'S-02': () => 'Tu reporte menciona una señal de peligro.',
  'S-03': (s) => `La falla que marca el tablero y lo que notas al manejar coinciden en ${nombre(s)}.`,
};

// "a", "a y b", "a, b y c"
const lista = (cosas) =>
  cosas.length <= 1 ? (cosas[0] ?? '') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1)}`;

function porQue(resultado) {
  const { regla_seguridad, factor_principal, sistema_principal } = resultado;
  if (regla_seguridad) return POR_QUE_SEGURIDAD[regla_seguridad]?.(sistema_principal) ?? '';
  if (['P-02', 'P-03'].includes(factor_principal)) return 'Lo que más pesó es que el servicio está vencido.';
  if (sistema_principal) return `Lo que más pesó fue lo que reportaste en ${nombre(sistema_principal)}.`;
  return '';
}

export function explicarResultado(resultado) {
  const urgencia = resultado.urgencia_nivel ?? 'media';
  const partes = [QUE_HACER[urgencia] ?? QUE_HACER.media, porQue(resultado)];

  const piso = resultado.reglas_piso_aplicadas ?? [];
  if (!resultado.regla_seguridad && piso.includes('F-02')) {
    partes.push('No baja de revisión mientras falten datos por confirmar.');
  }

  const faltan = (resultado.faltantes ?? []).map((f) => DATO[f]).filter(Boolean);
  if (faltan.length) {
    partes.push(`Falta confirmar ${lista(faltan)}.`);
    if (resultado.regla_seguridad) partes.push('Aunque falten esos datos, la indicación no cambia.');
  }

  partes.push(
    ['inmediata', 'alta'].includes(urgencia)
      ? 'Coordinación te confirmará qué sigue.'
      : 'Coordinación decide si la unidad sale.',
  );
  return partes.filter(Boolean).join(' ');
}
