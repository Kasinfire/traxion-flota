// Único punto de contacto con el backend. Ninguna página usa fetch directo.
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const TIEMPO_LIMITE_MS = 15000;

// El token vive en sessionStorage: sobrevive a recargar la página y se borra al cerrar la pestaña.
let token = sessionStorage.getItem('milla_token');
export const guardarToken = (nuevo) => {
  token = nuevo;
  if (nuevo) sessionStorage.setItem('milla_token', nuevo);
  else sessionStorage.removeItem('milla_token');
};

// Quién entró (número, nombre, perfil y unidad), para el menú y para proteger las rutas.
// Vive junto al token y se borra con él.
export const leerSesion = () => {
  if (!token) return null;
  try {
    return JSON.parse(sessionStorage.getItem('milla_sesion'));
  } catch {
    return null;
  }
};
const guardarSesion = (sesion) => {
  if (sesion) sessionStorage.setItem('milla_sesion', JSON.stringify(sesion));
  else sessionStorage.removeItem('milla_sesion');
};

export class ErrorApi extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

async function pedir(metodo, ruta, cuerpo) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), TIEMPO_LIMITE_MS);
  try {
    const res = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: control.signal,
    });
    const datos = await res.json().catch(() => ({}));
    if (!res.ok) throw new ErrorApi(res.status, datos.error ?? 'No se pudo completar la acción.');
    return datos;
  } catch (err) {
    if (err instanceof ErrorApi) throw err;
    throw new ErrorApi(0, 'Sin conexión con el servidor.');
  } finally {
    clearTimeout(reloj);
  }
}

// simulado: quitar en la misión 4D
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
    sintomas: ['Pérdida de potencia', 'Ruido extraño', 'Fuga de aceite', 'Vibración', 'Testigo encendido'],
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

// simulado: lee lo que contestó el operador, en orden, y decide qué sigue. Pasos:
// ruta › peligro › sistema › sintoma › (tablero › codigo) › extra… › confirmar › fin.
function simularAgente({ mensajes }) {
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
      est.categoria = valorOpcion(r);
      paso = 'sintoma';
    } else if (paso === 'sintoma') {
      est.sintoma = valorOpcion(r);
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
        for (const k of ['sintoma', 'falla_en_tablero', 'codigo', 'visibilidad_tapada']) delete est[k];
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

  // paso === 'fin': resultado. Placeholder del motor de reglas (la misión 4B lo reemplaza).
  if (est.senal_peligro) {
    return {
      tipo: 'resultado',
      mensaje: `Marcaste una señal de peligro. Por seguridad, la unidad necesita inspección antes de volver a ruta.${est.en_ruta ? ' Detenla en un lugar seguro.' : ''}`,
      datos_extraidos: datos,
      resultado: {
        nivel: 'rojo',
        accion: 'intervenir',
        urgencia_nivel: 'inmediata',
        regla_seguridad: 'S-02',
        confianza: 'baja',
        faltantes: ['sistema'],
      },
      origen_explicacion: 'plantilla',
    };
  }
  const faltantes = [
    ...(config.sistema ? [] : ['sistema']),
    ...(est.falla_en_tablero && est.codigo === null ? ['codigo_exacto'] : []),
    ...extrasDe(est).filter((k) => est[k] === null),
  ];
  const seguridad =
    ['frenos', 'direccion'].includes(config.sistema) && est.falla_en_tablero && est.sintoma;
  return {
    tipo: 'resultado',
    mensaje: seguridad
      ? `La unidad tiene una falla ${tema} y el tablero la marca. Por seguridad necesita inspección antes de volver a ruta.`
      : `Tu reporte sobre ${est.categoria && est.categoria !== OTRA ? categoria : 'la unidad'} está listo. Coordinación lo revisa y te dice qué sigue.`,
    datos_extraidos: datos,
    resultado: {
      nivel: seguridad ? 'rojo' : 'amarillo',
      accion: seguridad ? 'intervenir' : 'revisar',
      urgencia_nivel: seguridad ? 'inmediata' : 'media',
      regla_seguridad: seguridad ? 'S-03' : null,
      confianza: ['alta', 'media', 'baja'][Math.min(faltantes.length, 2)],
      faltantes,
    },
    origen_explicacion: 'plantilla',
  };
}

// simulado: historial de reportes por unidad (pantalla Mis reportes). Datos ficticios de las tres
// unidades de la demo. Cada reporte trae quién lo hizo (`operador`), cuándo (`fecha` con hora) y
// la gravedad (`nivel`: rojo, amarillo o verde). `paso` es el avance del reporte actual:
// 0 enviado, 1 coordinación lo vio, 2 en taller, 3 atendido.
const OPERADORES = {
  rafael: { nombre: 'Rafael Gómez', numero: '40218' },
  marcos: { nombre: 'Marcos Rivera', numero: '40377' },
  elena: { nombre: 'Elena Ruiz', numero: '40452' },
};
const hoyA = (hora, minuto) => {
  const d = new Date();
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();
};
const HISTORIALES = {
  'U-07': () => ({
    actual: {
      unidad_id: 'U-07',
      fecha: hoyA(7, 20),
      operador: OPERADORES.rafael,
      texto: 'Tiene falla en frenos y vibra al frenar en la bajada',
      nivel: 'rojo',
      estado: 'en_revision',
      paso: 1,
      mensaje:
        'Laura revisó tu reporte: U-07 va a taller. Por seguridad no salgas a ruta con ella.',
      pendientes: [
        { texto: 'Revisión de frenos', responsable: 'Taller', hecho: false },
        { texto: 'Reparación si hace falta', responsable: 'Taller', hecho: false },
        { texto: 'Liberar la unidad', responsable: 'Laura M.', hecho: false },
      ],
    },
    anteriores: [
      {
        unidad_id: 'U-07',
        fecha: '2026-12-03T16:40:00',
        operador: OPERADORES.rafael,
        texto: 'Suena algo atrás cuando paso topes',
        sistema: 'Suspensión',
        nivel: 'amarillo',
        estado: 'atendido',
        fecha_estado: '2026-12-04T12:00:00',
      },
      {
        unidad_id: 'U-07',
        fecha: '2026-11-21T18:05:00',
        operador: OPERADORES.marcos,
        texto: 'Se prendió el foco de la batería',
        sistema: 'Eléctrico',
        nivel: 'amarillo',
        estado: 'atendido',
        fecha_estado: '2026-11-22T12:00:00',
      },
      {
        unidad_id: 'U-07',
        fecha: '2026-11-10T06:55:00',
        operador: OPERADORES.rafael,
        texto: 'La llanta de adelante se ve baja',
        sistema: 'Llantas',
        nivel: 'verde',
        estado: 'cerrado',
        fecha_estado: '2026-11-10T12:00:00',
      },
    ],
  }),
  'U-03': () => ({
    actual: null,
    anteriores: [
      {
        unidad_id: 'U-03',
        fecha: '2026-12-05T17:30:00',
        operador: OPERADORES.elena,
        texto: 'Se siente duro el volante al girar',
        sistema: 'Dirección',
        nivel: 'rojo',
        estado: 'atendido',
        fecha_estado: '2026-12-07T12:00:00',
      },
      {
        unidad_id: 'U-03',
        fecha: '2026-11-18T07:10:00',
        operador: OPERADORES.rafael,
        texto: 'El limpiaparabrisas hace ruido',
        sistema: 'Otro',
        nivel: 'verde',
        estado: 'cerrado',
        fecha_estado: '2026-11-18T12:00:00',
      },
    ],
  }),
  'U-11': () => ({
    actual: {
      unidad_id: 'U-11',
      fecha: hoyA(6, 50),
      operador: OPERADORES.rafael,
      texto: 'Se prende el testigo de las llantas de vez en cuando',
      nivel: 'amarillo',
      estado: 'enviado',
      paso: 0,
      mensaje: 'Tu reporte ya llegó a coordinación. Laura lo va a revisar.',
      pendientes: [
        { texto: 'Revisión de llantas', responsable: 'Taller', hecho: false },
        { texto: 'Liberar la unidad', responsable: 'Laura M.', hecho: false },
      ],
    },
    anteriores: [
      {
        unidad_id: 'U-11',
        fecha: '2026-12-01T19:15:00',
        operador: OPERADORES.marcos,
        texto: 'Vibra el volante cuando voy a más de 80',
        sistema: 'Llantas',
        nivel: 'amarillo',
        estado: 'atendido',
        fecha_estado: '2026-12-02T12:00:00',
      },
    ],
  }),
};
function historialSimulado(unidadId) {
  const base = { coordinadora: 'Laura', actual: null, anteriores: [] };
  return { ...base, ...(HISTORIALES[unidadId]?.() ?? {}) };
}

// Un endpoint de REQUERIMIENTOS 2.3 = una función de una línea. Agrega aquí los que falten.
export const api = {
  salud: () => pedir('GET', '/health'),

  // Sesión. iniciarSesion regresa { numero, nombre, perfil, unidad, token } y guarda el token.
  identificar: (numero) => pedir('POST', '/api/sesion/identificar', { numero }),
  iniciarSesion: async ({ numero, contrasena, unidad }) => {
    const sesion = await pedir('POST', '/api/sesion', { numero, contrasena, unidad });
    guardarToken(sesion.token);
    const { token: _token, ...datos } = sesion;
    guardarSesion(datos);
    return sesion;
  },
  cerrarSesion: async () => {
    await pedir('DELETE', '/api/sesion').catch(() => {});
    guardarToken(null);
    guardarSesion(null);
  },

  // Flota ya ordenada por prioridad. estado opcional, por ejemplo 'programada'.
  unidades: (estado) => pedir('GET', `/api/unidades${estado ? `?estado=${estado}` : ''}`),
  unidad: (id) => pedir('GET', `/api/unidades/${id}`),
  // Coordinación: corrige datos (vacío = null), cambia estado y confirma la reasignación.
  // Las tres regresan el detalle de la unidad ya reevaluado.
  actualizarUnidad: (id, cambios) => pedir('PATCH', `/api/unidades/${id}`, cambios),
  cambiarEstado: (id, estado) => pedir('PATCH', `/api/unidades/${id}/estado`, { estado }),
  reasignar: (id, candidata_id) => pedir('POST', `/api/unidades/${id}/reasignar`, { candidata_id }),

  // Agenda del taller (reglas 13.4). cita = { fecha, bahia, hora_inicio, duracion_horas, indicaciones }.
  agenda: (fecha) => pedir('GET', `/api/agenda${fecha ? `?fecha=${fecha}` : ''}`),
  programar: (id, cita) => pedir('POST', `/api/unidades/${id}/agenda`, cita),
  // Reglas 13.3: liberar después del taller, o regresarle el resultado con un comentario.
  liberar: (id) => pedir('POST', `/api/unidades/${id}/liberar`),
  regresarAlTaller: (id, comentario) =>
    pedir('POST', `/api/unidades/${id}/regresar`, { comentario }),

  // Taller (RF-36): envía lo que encontró. cuerpo = { codigo_confirmado, alerta_correcta, hallazgos,
  // costos: [{ concepto, monto }] }. Regresa el detalle con `servicio_actual`.
  registrarServicio: (id, cuerpo) => pedir('POST', `/api/unidades/${id}/servicio`, cuerpo),

  // Captura con botones o datos estructurados. Regresa el objeto del motor (reglas 11).
  evaluar: ({ unidad_id, reporte, canal = 'botones' }) =>
    pedir('POST', '/api/evaluaciones', { unidad_id, reporte, canal }),
  // simulado: historial del operador (pantalla Mis reportes). Todavía no hay endpoint; cuando
  // exista se cambia por pedir('GET', ...). Regresa { coordinadora, actual, anteriores }.
  misReportes: async ({ unidad_id }) => {
    await new Promise((r) => setTimeout(r, 400));
    return historialSimulado(unidad_id);
  },
  // simulado (misión 4D lo cambia por pedir('POST', '/api/agente', cuerpo)).
  // Recibe { unidad_id, mensajes, datos_extraidos }.
  agente: async (cuerpo) => {
    await new Promise((r) => setTimeout(r, 800));
    return simularAgente(cuerpo);
  },
};
