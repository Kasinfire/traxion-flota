// Conversación guiada del chat del operador (RF-05 a RF-09, reglas 5.2 y 5.5). Decide la siguiente
// pregunta a partir del historial; no calcula riesgo. Al terminar regresa { tipo: 'fin', est }
// y agente.js arma el reporte para el motor. Es la misma lógica que tenía el chat simulado.

// Menú del paso "sistema". Los cinco primeros sistemas son los del catálogo del motor
// (V-03: frenos, motor, direccion, llantas, electrico). Frenos y dirección van primero porque
// son los que activan reglas de seguridad. Enfriamiento va dentro de `motor`. Carrocería y
// "Otra falla" no tienen sistema en el catálogo: cuentan como dato faltante.
// `de` y `en` son las formas para armar frases ("falla del motor", "¿qué notas en el motor?").
// Los síntomas de peligro (no frena, humo, volante que se jalonea) se preguntan antes.
const CATEGORIAS = {
  Frenos: {
    sistema: 'frenos',
    de: 'de los frenos',
    en: 'en los frenos',
    sintomas: ['Vibración al frenar', 'Rechinido o ruido', 'Pedal blando', 'Tarda en frenar'],
  },
  Dirección: {
    sistema: 'direccion',
    de: 'de la dirección',
    en: 'en la dirección',
    sintomas: ['Volante duro', 'Se va de lado', 'Ruido al girar', 'Vibración en el volante'],
  },
  Motor: {
    sistema: 'motor',
    de: 'del motor',
    en: 'en el motor',
    sintomas: [
      'Pérdida de potencia',
      'Ruido extraño',
      'Fuga de aceite',
      'Vibración',
      'Testigo encendido',
    ],
  },
  Llantas: {
    sistema: 'llantas',
    de: 'de las llantas',
    en: 'en las llantas',
    sintomas: ['Ponchada o sin aire', 'Vibración', 'Desgaste disparejo', 'Golpe o daño visible'],
  },
  'Eléctrico y luces': {
    sistema: 'electrico',
    de: 'del sistema eléctrico',
    en: 'en el sistema eléctrico',
    sintomas: [
      'No enciende una luz',
      'Direccionales no funcionan',
      'Batería débil o no arranca',
      'Testigo encendido',
    ],
  },
  'Enfriamiento y anticongelante': {
    sistema: 'motor',
    extras: ['temperatura_operacion'],
    de: 'del sistema de enfriamiento',
    en: 'en el sistema de enfriamiento',
    sintomas: ['Nivel bajo de anticongelante', 'Fuga de líquido', 'Se sobrecalienta'],
  },
  'Carrocería y vidrios': {
    visibilidad: true,
    de: 'de la carrocería o los vidrios',
    en: 'en la carrocería o los vidrios',
    sintomas: [
      'Parabrisas estrellado o roto',
      'Retrovisor roto o suelto',
      'Limpiadores no funcionan',
      'Puerta o ventana dañada',
    ],
  },
  'Otra falla': { de: 'de la unidad', en: 'en la unidad' },
};
const OTRA = 'Otra falla';
// Síntomas cuando el operador no sabe qué parte es.
const SINTOMAS_GENERALES = [
  'Vibración',
  'Ruido',
  'Fuga',
  'Testigo encendido',
  'Pérdida de potencia',
  'Se va de lado',
];
// Datos extra por sistema (reglas 5.2). Cada uno se pregunta en su turno.
const DATOS_EXTRA = {
  frenos: ['fecha_cambio_balatas'],
  motor: ['nivel_aceite', 'temperatura_operacion'],
  direccion: ['fecha_alineacion'],
  llantas: ['presion_llantas', 'profundidad_dibujo'],
  electrico: ['antiguedad_bateria'],
};
const FECHAS = ['Hace menos de 6 meses', 'Más de 6 meses', 'No sé'];
const PREGUNTA_EXTRA = {
  fecha_cambio_balatas: ['¿Cuándo se cambiaron las balatas por última vez?', FECHAS],
  nivel_aceite: ['¿Cómo está el nivel de aceite?', ['Normal', 'Bajo', 'No sé']],
  temperatura_operacion: ['¿Cómo está la temperatura del motor?', ['Normal', 'Alta', 'No sé']],
  fecha_alineacion: ['¿Cuándo se alineó la unidad por última vez?', FECHAS],
  presion_llantas: ['¿Cómo está la presión de las llantas?', ['Normal', 'Baja', 'No sé']],
  profundidad_dibujo: [
    '¿Cómo está el dibujo de las llantas?',
    ['Todavía tiene dibujo', 'Ya está liso', 'No sé'],
  ],
  antiguedad_bateria: [
    '¿Qué antigüedad tiene la batería?',
    ['Menos de 2 años', 'Más de 2 años', 'No sé'],
  ],
};
// Señales de peligro inmediato (reglas 5.5): activan S-02 sin buscar palabras.
const PELIGROS = [
  'No frena o el pedal se va al fondo',
  'Humo, fuego u olor a quemado',
  'El volante se jalonea o no gira',
];
const NINGUNO = 'No, nada de esto';
const NO_SE = 'No sé';
const CAMBIAR_PARTE = 'Cambiar la parte';
const CAMBIAR_SINTOMA = 'Cambiar el síntoma';

const valorOpcion = (r) => (r === NO_SE ? null : r);
const sino = (r) => {
  if (/^no s[eé]/i.test(r)) return null;
  if (/^no/i.test(r)) return false;
  return /^s[ií]/i.test(r) ? true : null;
};
const extrasDe = (est) => {
  const c = CATEGORIAS[est.categoria];
  return c?.extras ?? DATOS_EXTRA[c?.sistema] ?? [];
};
const siguienteExtra = (est) => extrasDe(est).find((k) => !(k in est));
const irExtra = (est) => (siguienteExtra(est) ? 'extra' : 'confirmar');
const despuesDeSintoma = (est) => {
  const c = CATEGORIAS[est.categoria];
  if (c?.sistema) return 'tablero';
  return c?.visibilidad ? 'visibilidad' : 'confirmar';
};

// Si el operador escribe el sistema en lugar de elegirlo ("se calienta el motor"), se busca por
// palabras. Sin coincidencia queda como "Otra falla" (sistema desconocido, cuenta como faltante).
const PALABRAS = [
  ['Frenos', /fren|balata|pedal/i],
  ['Dirección', /direcci|volante/i],
  ['Enfriamiento y anticongelante', /anticongel|enfria|radiador|sobrecal/i],
  ['Motor', /motor|aceite|potencia/i],
  ['Llantas', /llanta|neum|ponch|rueda/i],
  ['Eléctrico y luces', /el[eé]ctric|luz|luces|bater|direccional/i],
  ['Carrocería y vidrios', /carrocer|vidrio|parabrisas|retrovisor|puerta|ventana/i],
];
function categoriaDe(r) {
  if (r === NO_SE) return null;
  if (CATEGORIAS[r]) return r;
  return PALABRAS.find(([, patron]) => patron.test(r))?.[0] ?? OTRA;
}
const opcionesDeSintoma = (est) =>
  est.categoria === null ? SINTOMAS_GENERALES : (CATEGORIAS[est.categoria]?.sintomas ?? []);

// Lee lo que contestó el operador, en orden, y decide qué sigue. Pasos:
// ruta › peligro › sistema › sintoma › (tablero › codigo) › extra… › confirmar › fin.
// El backend no guarda nada entre turnos: cada turno se recalcula con el historial completo.
export function siguienteTurno(mensajes = []) {
  const respuestas = mensajes.filter((m) => m.rol === 'usuario').map((m) => m.texto);
  let paso = 'ruta';
  let est = {};
  for (const r of respuestas) {
    if (paso === 'ruta') {
      if (/^(sí|si|no)(?!\p{L})/iu.test(r)) {
        est.en_ruta = /^s/i.test(r);
        // Solo en ruta se pregunta por peligro inmediato; en patio o taller va directo al reporte.
        paso = est.en_ruta ? 'peligro' : 'sistema';
      }
    } else if (paso === 'peligro') {
      if (PELIGROS.includes(r)) {
        est.senal_peligro = true;
        paso = 'fin';
      } else if (r === NINGUNO) {
        est.senal_peligro = false;
        paso = 'sistema';
      }
    } else if (paso === 'sistema') {
      est.categoria = categoriaDe(r);
      if (est.categoria === OTRA && !CATEGORIAS[r])
        est.texto_libre = [...(est.texto_libre ?? []), r];
      paso = 'sintoma';
    } else if (paso === 'sintoma') {
      est.sintoma = valorOpcion(r);
      if (r !== NO_SE && !opcionesDeSintoma(est).includes(r)) {
        est.texto_libre = [...(est.texto_libre ?? []), r];
      }
      paso = despuesDeSintoma(est);
    } else if (paso === 'visibilidad') {
      est.visibilidad_tapada = sino(r);
      paso = 'confirmar';
    } else if (paso === 'tablero') {
      est.falla_en_tablero = sino(r);
      paso = est.falla_en_tablero ? 'codigo' : irExtra(est);
    } else if (paso === 'codigo') {
      est.codigo = /^no (lo )?s[eé]/i.test(r) ? null : r;
      paso = irExtra(est);
    } else if (paso === 'extra') {
      est[siguienteExtra(est)] = valorOpcion(r);
      paso = irExtra(est);
    } else if (paso === 'confirmar') {
      if (r === 'Sí') {
        paso = 'fin';
      } else if (r === CAMBIAR_PARTE) {
        est = { en_ruta: est.en_ruta, senal_peligro: est.senal_peligro };
        paso = 'sistema';
      } else if (r === CAMBIAR_SINTOMA) {
        for (const k of ['sintoma', 'falla_en_tablero', 'codigo', 'visibilidad_tapada'])
          delete est[k];
        paso = 'sintoma';
      }
    }
  }

  const config = CATEGORIAS[est.categoria] ?? CATEGORIAS[OTRA];
  const categoria = est.categoria?.toLowerCase();
  const tema = config.de ?? 'de la unidad';
  const datos = Object.fromEntries(
    Object.entries({ ...est, sistema: config.sistema }).filter(([, v]) => v !== undefined),
  );
  const pregunta = (mensaje, opciones, tipo = 'pregunta') => ({
    tipo,
    mensaje,
    ...(opciones && { opciones }),
    datos_extraidos: datos,
  });

  if (paso === 'ruta') {
    return pregunta('Primero necesito saber: ¿estás en ruta en este momento?', [
      'Sí, estoy en ruta',
      'No, estoy en patio o taller',
    ]);
  }
  if (paso === 'peligro') {
    return pregunta(
      'Detén la unidad en un lugar seguro antes de contestar. ¿Pasa alguna de estas cosas ahora mismo?',
      [...PELIGROS, NINGUNO],
    );
  }
  if (paso === 'sistema') {
    return pregunta('¿En qué sistema está la falla? Si no estás seguro, elige "No sé".', [
      ...Object.keys(CATEGORIAS),
      NO_SE,
    ]);
  }
  if (paso === 'sintoma') {
    if (est.categoria === null) {
      return pregunta('¿Qué notaste? Elige una opción o escríbelo con tus palabras.', [
        ...SINTOMAS_GENERALES,
        NO_SE,
      ]);
    }
    return config.sintomas
      ? pregunta(`¿Qué notas ${config.en}? Elige una opción o escríbelo con tus palabras.`, [
          ...config.sintomas,
          NO_SE,
        ])
      : pregunta('Cuéntame con tus palabras qué está pasando.');
  }
  if (paso === 'visibilidad') return pregunta('¿Te tapa la vista?', ['Sí', 'No', NO_SE]);
  if (paso === 'tablero') {
    return pregunta(`¿El tablero marca una falla ${tema}?`, ['Sí', 'No', NO_SE]);
  }
  if (paso === 'codigo') {
    return pregunta('¿Sabes el código exacto que marca? Escríbelo, por ejemplo C1201.', [
      'No lo sé',
    ]);
  }
  if (paso === 'extra') return pregunta(...PREGUNTA_EXTRA[siguienteExtra(est)]);
  if (paso === 'confirmar') {
    const partes = [
      categoria,
      est.sintoma?.toLowerCase(),
      est.falla_en_tablero && 'el tablero marca falla',
    ].filter(Boolean);
    const resumen = partes.length ? partes.join(', ') : 'no sabes qué le pasa a la unidad';
    return pregunta(
      `Entendí: ${resumen}. ¿Es correcto?`,
      ['Sí', CAMBIAR_PARTE, CAMBIAR_SINTOMA],
      'confirmacion',
    );
  }

  // paso === 'fin': ya no hay preguntas. agente.js arma el reporte y llama al motor.
  return { tipo: 'fin', est, config, datos_extraidos: datos };
}
