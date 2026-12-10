// Explicación sin LLM a partir del objeto del motor (reglas 10). Función pura: es el plan B cuando
// Gemini no responde a tiempo. Nunca cambia nivel, acción ni urgencia: solo los pone en palabras.

const SISTEMA = {
  frenos: 'los frenos',
  motor: 'el motor',
  direccion: 'la dirección',
  llantas: 'las llantas',
  electrico: 'el sistema eléctrico',
};

const DATO = {
  km_desde_servicio: 'los km desde el último servicio',
  condicion_ruta: 'la ruta asignada',
  codigos_activos: 'la lectura de códigos',
  codigo_exacto: 'el código exacto de la falla',
  fecha_cambio_balatas: 'el último cambio de balatas',
  nivel_aceite: 'el nivel de aceite',
  temperatura_operacion: 'la temperatura del motor',
  fecha_alineacion: 'la última alineación',
  presion_llantas: 'la presión de las llantas',
  profundidad_dibujo: 'el dibujo de las llantas',
  antiguedad_bateria: 'la antigüedad de la batería',
  sistema: 'qué parte falla',
};

const AVISO = {
  inmediata: 'Por seguridad, la unidad necesita inspección antes de volver a ruta.',
  alta: 'La unidad no debe salir a ruta de sierra ni de carga pesada hasta que la revisen.',
  media: 'Coordinación la va a revisar en los próximos días.',
  baja: 'Por ahora puede seguir operando; se revisa en su siguiente servicio.',
};

const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0]);

export function explicacionPlantilla(resultado) {
  const parte = SISTEMA[resultado.sistema_principal];
  const partes = [
    parte ? `Tu reporte sobre ${parte} quedó registrado.` : 'Tu reporte quedó registrado.',
    AVISO[resultado.urgencia_nivel] ?? AVISO.media,
  ];
  const faltan = (resultado.faltantes ?? []).map((f) => DATO[f]).filter(Boolean);
  if (faltan.length) partes.push(`El taller confirmará ${lista(faltan)}.`);
  return partes.join(' ');
}
