// Única tabla de presentación por nivel y urgencia. Los textos de urgencia vienen del motor;
// aquí solo se decide cómo se ven. Avisos al operador: docs/reglas_de_riesgo.md, 10.2.

export const NIVELES = {
  rojo: { accion: 'Intervenir', color: 'var(--rojo)', texto: 'var(--rojo-texto)', fondo: 'var(--rojo-fondo)' },
  amarillo: { accion: 'Revisar', color: 'var(--amarillo)', texto: 'var(--amarillo-texto)', fondo: 'var(--amarillo-fondo)' },
  verde: { accion: 'Mantener', color: 'var(--verde)', texto: 'var(--verde-texto)', fondo: 'var(--verde-fondo)' },
};

export const NIVEL_NOMBRE = { rojo: 'Rojo', amarillo: 'Amarillo', verde: 'Verde' };

// Texto corto para tablas. El texto largo es `urgencia` del objeto del motor.
export const URGENCIA_CORTA = {
  inmediata: 'Inmediata',
  alta: '24–48 h',
  media: '7 días',
  baja: 'Siguiente servicio',
};

export const AVISO_OPERADOR = {
  inmediata: 'Por seguridad, no salgas a ruta hasta que coordinación te confirme.',
  alta: 'No salgas a ruta de sierra ni carga pesada. Coordinación te dirá qué unidad usar.',
  media: 'Reporte enviado. Coordinación decide si la unidad sale.',
  baja: 'Reporte enviado. Coordinación decide si la unidad sale.',
};

// Lo que ve el operador (UX-15): la gravedad en palabras y la urgencia que corresponde al nivel
// cuando el resultado llega sin `urgencia_nivel`. Una regla de seguridad siempre es inmediata.
export const GRAVEDAD_OPERADOR = {
  rojo: 'Gravedad alta',
  amarillo: 'Gravedad media',
  verde: 'Gravedad baja',
};
export const URGENCIA_POR_NIVEL = { rojo: 'alta', amarillo: 'media', verde: 'baja' };
export const CONFIANZA = { alta: 'Alta', media: 'Media', baja: 'Baja' };

export const estiloNivel = (nivel) => NIVELES[nivel] ?? NIVELES.amarillo;
