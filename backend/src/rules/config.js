// Pesos, umbrales, multiplicadores, palabras de S-02 y catálogos fijos (docs/reglas_de_riesgo.md, 3 a 9).
// Si cambias un valor aquí, cambia también el documento de reglas y las pruebas.

export const VERSION_REGLAS = '2.0';

export const SISTEMAS = ['frenos', 'motor', 'direccion', 'llantas', 'electrico'];
export const GRAVEDADES = ['baja', 'media', 'alta', 'critica', 'desconocida'];
export const CONDICIONES = ['ciudad', 'carretera', 'sierra', 'carga_pesada'];

export const NOMBRE_SISTEMA = {
  frenos: 'frenos',
  motor: 'motor',
  direccion: 'dirección',
  llantas: 'llantas',
  electrico: 'eléctrico',
};

// Sistemas donde una falla pone en riesgo inmediato a los pasajeros (S-01, S-03, P-04).
export const SISTEMAS_CRITICOS = ['frenos', 'direccion'];

export const INTERVALO_REFERENCIA_KM = 50000;

// Reglas 6.1: K = km_desde_servicio / intervalo
export const KILOMETRAJE = {
  vencido: 1.0,
  muy_vencido: 1.6,
  puntos_vencido: 15,
  puntos_muy_vencido: 30,
};

// Reglas 6.2
export const PUNTOS_GRAVEDAD = { critica: 45, alta: 35, media: 20, baja: 5 };
export const PUNTOS = {
  codigo_adicional: 10, // P-05
  sintoma: 20, // P-06
  coincidencia: 10, // P-07
  historial: 10, // P-08
  conduccion: 10, // P-09
  antiguedad: 5, // P-10
};
export const HISTORIAL_DIAS = 180;
export const EVENTOS_BRUSCOS_LIMITE = 5;
export const ANTIGUEDAD_LIMITE_ANIOS = 8;

// Reglas 7. `null` (ruta desconocida) usa el peor caso.
export const MULTIPLICADORES = { ciudad: 1.0, carretera: 1.1, sierra: 1.3, carga_pesada: 1.3 };
export const MULTIPLICADOR_DESCONOCIDO = 1.3;

// Reglas 8
export const UMBRALES = { amarillo: 40, rojo: 70 };
export const ORDEN_NIVEL = { verde: 0, amarillo: 1, rojo: 2 };
export const ACCION = { verde: 'mantener', amarillo: 'revisar', rojo: 'intervenir' };
export const URGENCIA = {
  inmediata: 'Inmediata · no vuelve a ruta hasta inspección',
  alta: 'En 24 a 48 horas · no sale a ruta de sierra ni carga pesada',
  media: 'En los próximos 7 días',
  baja: 'Siguiente servicio programado',
};
export const URGENCIA_POR_NIVEL = { verde: 'baja', amarillo: 'media', rojo: 'alta' };

// Reglas 5.1 y 5.2
export const DATOS_MINIMOS = ['km_desde_servicio', 'condicion_ruta', 'codigos_activos'];
export const DATOS_EXTRA = {
  frenos: ['fecha_cambio_balatas'],
  motor: ['nivel_aceite', 'temperatura_operacion'],
  direccion: ['fecha_alineacion'],
  llantas: ['presion_llantas', 'profundidad_dibujo'],
  electrico: ['antiguedad_bateria'],
};

// Reglas 4.1. Se comparan sin acentos y en minúsculas.
export const PALABRAS_PELIGRO = [
  'no frena',
  'sin frenos',
  'pedal se va al fondo',
  'humo',
  'olor a quemado',
  'fuego',
  'se jalonea el volante',
  'no gira',
  'direccion dura de repente',
];
export const PALABRAS_PELIGRO_FRENOS = ['fuga de aire'];
