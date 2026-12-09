// Nombres para mostrar los datos del backend. Un solo lugar para no repetir textos entre pantallas.

export const NOMBRE_SISTEMA = {
  frenos: 'Frenos',
  motor: 'Motor',
  direccion: 'Dirección',
  llantas: 'Llantas',
  electrico: 'Eléctrico',
};
export const SISTEMAS = Object.keys(NOMBRE_SISTEMA);

export const TIPO_UNIDAD = { autobus: 'Autobús', van: 'Van' };

export const CONDICION_RUTA = {
  ciudad: 'ciudad',
  carretera: 'carretera',
  sierra: 'sierra',
  carga_pesada: 'carga pesada',
};

export const ESTADO_MANTENIMIENTO = {
  sin_accion: 'Sin acción',
  pendiente: 'Pendiente',
  programada: 'Programada en taller',
  en_taller: 'En taller',
  liberada: 'Liberada',
};

// Respuesta del taller a "¿La alerta de MILLA era correcta?" (RF-36).
export const ALERTA_CORRECTA = { si: 'Sí', en_parte: 'En parte', no: 'No' };

// Faltantes del motor (reglas 5) en palabras de coordinación.
export const NOMBRE_DATO = {
  km_desde_servicio: 'Km desde el último servicio',
  condicion_ruta: 'Ruta asignada',
  codigos_activos: 'Lectura de códigos de falla',
  codigo_exacto: 'Código exacto de la falla',
  fecha_cambio_balatas: 'Último cambio de balatas',
  nivel_aceite: 'Nivel de aceite',
  temperatura_operacion: 'Temperatura de operación',
  fecha_alineacion: 'Última alineación',
  presion_llantas: 'Presión de llantas',
  profundidad_dibujo: 'Profundidad del dibujo',
  antiguedad_bateria: 'Antigüedad de la batería',
  sistema: 'Sistema con la falla',
};

export const nombreRuta = (ruta) =>
  ruta ? `${ruta.nombre}, ${CONDICION_RUTA[ruta.condicion] ?? ruta.condicion}` : 'Sin ruta';

export const pesos = (n) =>
  n === null || n === undefined ? 'Sin dato' : `$${Math.round(n).toLocaleString('es-MX')}`;

// Reglas de seguridad y de piso (reglas 4 y 9) en una línea.
export const REGLA = {
  'S-01': 'código crítico en frenos o dirección',
  'S-02': 'el reporte menciona una señal de peligro inmediato',
  'S-03': 'falla y síntoma del mismo sistema en frenos o dirección',
  'F-01': 'servicio vencido',
  'F-02': 'faltan datos para confirmar',
  'F-03': 'regla de seguridad activa',
};
